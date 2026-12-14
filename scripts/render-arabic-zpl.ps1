param(
    [string]$Text = "",
    [string]$TextB64 = "",
    [string]$GraphicName = "HEADER",
    [int]$Width = 352,
    [int]$Height = 24,
    [int]$PosX = 24,
    [int]$PosY = 18,
    [string]$FontName = "Arial",
    [float]$FontSize = 17.0,
    [string]$Align = "Center"
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Drawing

if ($TextB64) {
    $bytes = [System.Convert]::FromBase64String($TextB64)
    $Text = [System.Text.Encoding]::UTF8.GetString($bytes)
}

$bmp = New-Object System.Drawing.Bitmap $Width, $Height
$graphics = [System.Drawing.Graphics]::FromImage($bmp)
$graphics.Clear([System.Drawing.Color]::White)
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::SingleBitPerPixelGridFit

$font = New-Object System.Drawing.Font($FontName, $FontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$brush = [System.Drawing.Brushes]::Black

$format = New-Object System.Drawing.StringFormat
if ($Align -eq "Right") {
    $format.Alignment = [System.Drawing.StringAlignment]::Far
} elseif ($Align -eq "Left") {
    $format.Alignment = [System.Drawing.StringAlignment]::Near
} else {
    $format.Alignment = [System.Drawing.StringAlignment]::Center
}
$format.LineAlignment = [System.Drawing.StringAlignment]::Center
$format.FormatFlags = [System.Drawing.StringFormatFlags]::DirectionRightToLeft

$rect = New-Object System.Drawing.RectangleF 0, 0, $Width, $Height
$graphics.DrawString($Text, $font, $brush, $rect, $format)

$widthBytes = [int][Math]::Ceiling($Width / 8.0)
$totalBytes = $widthBytes * $Height
$hexBuilder = New-Object System.Text.StringBuilder

for ($y = 0; $y -lt $Height; $y++) {
    for ($bx = 0; $bx -lt $widthBytes; $bx++) {
        $byteVal = 0
        for ($bit = 0; $bit -lt 8; $bit++) {
            $px = ($bx * 8) + $bit
            if ($px -lt $Width) {
                $color = $bmp.GetPixel($px, $y)
                if ($color.R -lt 128 -and $color.G -lt 128 -and $color.B -lt 128) {
                    $byteVal = $byteVal -bor (1 -shl (7 - $bit))
                }
            }
        }
        [void]$hexBuilder.Append($byteVal.ToString("X2"))
    }
}

$graphics.Dispose()
$bmp.Dispose()
$font.Dispose()

$dgCommand = "~DG$($GraphicName).GRX,$totalBytes,$widthBytes,$($hexBuilder.ToString())"
$xgCommand = "^FO$PosX,$PosY^XG$($GraphicName).GRX,1,1^FS"

Write-Output "$dgCommand`n$xgCommand"
