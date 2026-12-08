/**
 * Escritura a mano → texto con el reconocedor que trae Windows (sin internet).
 * Recibe renglones → trazos → puntos y devuelve un texto por renglón.
 */
import { execFile } from "node:child_process";

import { ipcMain } from "electron";

import { IPC_CHANNELS } from "./api";
import { isTrustedSender } from "./security";

import type { InkLines } from "./api";

const MAX_POINTS = 60_000;

export const isInkLines = (value: unknown): value is InkLines => {
  let points = 0;
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (line) =>
        Array.isArray(line) &&
        line.every(
          (stroke) =>
            Array.isArray(stroke) &&
            stroke.every(
              (p) =>
                Array.isArray(p) &&
                Number.isFinite(p[0]) &&
                Number.isFinite(p[1]) &&
                ++points <= MAX_POINTS,
            ),
        ),
    )
  );
};

export const SCRIPT = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.UI.Input.Inking.InkRecognizerContainer,Windows.UI.Input.Inking,ContentType=WindowsRuntime]
$null = [Windows.UI.Input.Inking.InkStrokeBuilder,Windows.UI.Input.Inking,ContentType=WindowsRuntime]
$null = [Windows.UI.Input.Inking.InkStrokeContainer,Windows.UI.Input.Inking,ContentType=WindowsRuntime]
$recognizers = (New-Object Windows.UI.Input.Inking.InkRecognizerContainer)
$all = @($recognizers.GetRecognizers())
$spanish = @($all | Where-Object { $_.Name -match 'Argentina' }) + @($all | Where-Object { $_.Name -match 'Espa|Spanish' })
if (-not $spanish.Count) { throw 'NO_SPANISH' }
$recognizers.SetDefaultRecognizer($spanish[0])
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' } | Select-Object -First 1
$asTask = $asTask.MakeGenericMethod([System.Collections.Generic.IReadOnlyList[Windows.UI.Input.Inking.InkRecognitionResult]])
$builder = New-Object Windows.UI.Input.Inking.InkStrokeBuilder
$lines = [Console]::In.ReadToEnd() | ConvertFrom-Json
$out = @(foreach ($line in $lines) {
  $container = New-Object Windows.UI.Input.Inking.InkStrokeContainer
  foreach ($stroke in $line) {
    $points = New-Object 'System.Collections.Generic.List[Windows.Foundation.Point]'
    foreach ($p in $stroke) { $points.Add((New-Object Windows.Foundation.Point([double]$p[0], [double]$p[1]))) }
    $container.AddStroke($builder.CreateStroke($points))
  }
  $task = $asTask.Invoke($null, @($recognizers.RecognizeAsync($container, 'All')))
  $task.Wait()
  (@($task.Result) | ForEach-Object { @($_.GetTextCandidates())[0] }) -join ' '
})
ConvertTo-Json -Compress -InputObject $out
`;

const recognize = (lines: InkLines) =>
  new Promise<string[]>((resolve, reject) => {
    const child = execFile(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-EncodedCommand",
        Buffer.from(SCRIPT, "utf16le").toString("base64"),
      ],
      { timeout: 30_000, windowsHide: true, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            new Error(
              stderr.includes("NO_SPANISH")
                ? "Falta el reconocimiento de escritura en español de Windows (Configuración → Hora e idioma → Idioma → Español → Escritura a mano)."
                : "No se pudo reconocer la letra.",
            ),
          );
          return;
        }
        try {
          resolve(JSON.parse(stdout));
        } catch {
          reject(new Error("No se pudo reconocer la letra."));
        }
      },
    );
    child.stdin?.end(JSON.stringify(lines));
  });

export const registerHandwritingIpc = (devUrl: string | null) => {
  ipcMain.handle(IPC_CHANNELS.handwriting, async (event, lines: unknown) => {
    try {
      if (!isTrustedSender(event.senderFrame?.url ?? "", devUrl)) {
        throw new Error("Origen no autorizado.");
      }
      if (!isInkLines(lines)) {
        throw new Error("No hay letra para reconocer (o es demasiada).");
      }
      return { ok: true, value: await recognize(lines) };
    } catch (e: any) {
      return {
        ok: false,
        error: { code: "INVALID_OPERATION", message: String(e.message) },
      };
    }
  });
};
