Add-Type -AssemblyName System.Drawing

$sourceDirectory = Join-Path $PSScriptRoot '..\images'
$outputDirectory = Join-Path $sourceDirectory 'web'
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null

$sources = Get-ChildItem -LiteralPath $sourceDirectory -File -Filter '*.jpg' | Sort-Object Name
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object MimeType -eq 'image/jpeg' |
  Select-Object -First 1
$qualityEncoder = [System.Drawing.Imaging.Encoder]::Quality
$encoderParameters = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParameters.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($qualityEncoder, [long]85)

for ($index = 0; $index -lt $sources.Count; $index++) {
  $source = [System.Drawing.Image]::FromFile($sources[$index].FullName)
  $target = New-Object System.Drawing.Bitmap(1000, 600)
  $graphics = [System.Drawing.Graphics]::FromImage($target)
  try {
    $graphics.Clear([System.Drawing.Color]::White)
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

    $sourceRatio = $source.Width / $source.Height
    $targetRatio = 1000 / 600
    if ($sourceRatio -gt $targetRatio) {
      $cropHeight = $source.Height
      $cropWidth = [int]($cropHeight * $targetRatio)
      $cropX = [int](($source.Width - $cropWidth) / 2)
      $cropY = 0
    } else {
      $cropWidth = $source.Width
      $cropHeight = [int]($cropWidth / $targetRatio)
      $cropX = 0
      $cropY = [int](($source.Height - $cropHeight) / 2)
    }

    $destination = New-Object System.Drawing.Rectangle(0, 0, 1000, 600)
    $crop = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropWidth, $cropHeight)
    $graphics.DrawImage($source, $destination, $crop, [System.Drawing.GraphicsUnit]::Pixel)
    $outputPath = Join-Path $outputDirectory ('photo-{0:D2}.jpg' -f ($index + 1))
    $target.Save($outputPath, $jpegCodec, $encoderParameters)
    Write-Output ('{0} -> {1}' -f $sources[$index].Name, (Split-Path $outputPath -Leaf))
  } finally {
    $graphics.Dispose()
    $target.Dispose()
    $source.Dispose()
  }
}

$encoderParameters.Dispose()
