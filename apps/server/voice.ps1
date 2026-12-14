# Speaks the host's lines with the voices Windows already has (no service, no key).
# Reads "<id> <base64 utf-8 text>" per line from stdin and writes <id>.wav into -OutDir. ASCII only.
param([string]$OutDir, [string]$Language = 'tr')
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
[void][Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]

$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices |
    Where-Object { $_.Language -like "$Language*" } | Select-Object -First 1
if (-not $voice) {
    [Console]::Out.WriteLine('novoice')
    exit 0
}
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() |
    Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
    Select-Object -First 1
$toStream = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = $voice
[Console]::Out.WriteLine("ready $($voice.DisplayName)")

while ($null -ne ($line = [Console]::In.ReadLine())) {
    $id, $payload = $line -split ' ', 2
    if ($id -notmatch '^\d+$') { continue }
    try {
        $text = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($payload))
        $task = $toStream.Invoke($null, @($synth.SynthesizeTextToStreamAsync($text)))
        $task.Wait()
        $source = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($task.Result)
        $file = [System.IO.File]::Create((Join-Path $OutDir "$id.wav"))
        $source.CopyTo($file)
        $file.Close()
        $source.Close()
        [Console]::Out.WriteLine("done $id")
    } catch {
        [Console]::Out.WriteLine("fail $id $($_.Exception.Message)")
    }
}
