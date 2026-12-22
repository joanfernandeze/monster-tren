# Escucha las grabaciones con el reconocedor de voz de Windows (sin conexion) y apunta que frase entiende.
# Uso: powershell -File tools/voices/escuchar.ps1 frases.json carpeta_wav es-ES salida.csv [parte] [partes]
param([string]$Frases, [string]$Carpeta, [string]$Idioma, [string]$Salida, [int]$Parte = 0, [int]$Partes = 1)
Add-Type -AssemblyName System.Speech
$culture = New-Object System.Globalization.CultureInfo $Idioma
$items = Get-Content -Raw -Encoding UTF8 $Frases | ConvertFrom-Json
$clean = { param($t) (($t -replace '[^\p{L}\p{Nd}'' ]', ' ') -replace '\s+', ' ').Trim() }
$choices = New-Object System.Speech.Recognition.Choices
$seen = @{}
foreach ($it in $items) {
  $t = & $clean $it.text
  if (-not $seen.ContainsKey($t.ToLower())) { $seen[$t.ToLower()] = $it.id; $choices.Add($t) }
}
$gb = New-Object System.Speech.Recognition.GrammarBuilder $choices
$gb.Culture = $culture
$engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine $culture
$engine.UpdateRecognizerSetting('CFGConfidenceRejectionThreshold', 0) # que diga siempre su mejor opcion
$engine.LoadGrammar((New-Object System.Speech.Recognition.Grammar $gb))
$rows = New-Object System.Collections.ArrayList
$n = -1
foreach ($it in $items) {
  $n++
  if ($n % $Partes -ne $Parte) { continue }
  $wav = Join-Path $Carpeta "$($it.id).wav"
  if (-not (Test-Path $wav)) { continue }
  $want = (& $clean $it.text).ToLower()
  $engine.SetInputToWaveFile($wav)
  $texts = @(); $conf = 0; $fin = 0
  while ($true) {
    $r = $null
    try { $r = $engine.Recognize() } catch { } # al acabarse el archivo, da error
    if ($null -eq $r) { break }
    $texts += $r.Text; $conf = [Math]::Max($conf, $r.Confidence)
    # donde acaba la frase buena, para poder cortar lo que sobre detras
    if ($fin -eq 0 -and $r.Text.ToLower() -eq $want) { $fin = ($r.Audio.AudioPosition + $r.Audio.Duration).TotalSeconds }
  }
  $engine.SetInputToNull()
  $got = ($texts -join ' | ')
  [void]$rows.Add([pscustomobject]@{ id = $it.id; ok = ($got.ToLower() -eq $want); conf = $conf.ToString('0.000', [Globalization.CultureInfo]::InvariantCulture); fin = $fin.ToString('0.000', [Globalization.CultureInfo]::InvariantCulture); texto = $it.text; oye = $got })
}
$rows | Export-Csv -NoTypeInformation -Encoding UTF8 $Salida
Write-Output "$($rows.Count) escuchadas, $(@($rows | Where-Object { -not $_.ok }).Count) distintas"
