# ClipNote 图标生成脚本（Windows PowerShell + .NET，无需 Node）
# 用法（在 clipnote 目录下）：powershell -ExecutionPolicy Bypass -File .\generate-icons.ps1

Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot 'icons'
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }

function Add-RoundedRect([System.Drawing.Drawing2D.GraphicsPath]$p, [float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
}

$purple     = [System.Drawing.Color]::FromArgb(255, 140, 120, 240)
$purpleDark = [System.Drawing.Color]::FromArgb(255, 111, 91, 214)
$white      = [System.Drawing.Color]::White

foreach ($size in @(16, 32, 48, 128)) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::Transparent)

  $bgPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  Add-RoundedRect $bgPath 0 0 $size $size ([single]($size * 0.24))
  $brush = New-Object System.Drawing.SolidBrush($purple)
  $g.FillPath($brush, $bgPath)

  $px = [single]($size * 0.30); $py = [single]($size * 0.24)
  $pw = [single]($size * 0.40); $ph = [single]($size * 0.52)
  $paper = New-Object System.Drawing.Drawing2D.GraphicsPath
  Add-RoundedRect $paper $px $py $pw $ph ([single]($size * 0.07))
  $wbrush = New-Object System.Drawing.SolidBrush($white)
  $g.FillPath($wbrush, $paper)

  $linePen = New-Object System.Drawing.Pen($purpleDark, [single][Math]::Max(1.0, $size * 0.05))
  $linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $lx1 = $px + $pw * 0.18; $lx2 = $px + $pw * 0.82
  $ly1 = $py + $ph * 0.32; $ly2 = $py + $ph * 0.52
  $g.DrawLine($linePen, $lx1, $ly1, $lx2, $ly1)
  $g.DrawLine($linePen, $lx1, $ly2, ($px + $pw * 0.62), $ly2)

  $file = Join-Path $outDir ("icon{0}.png" -f $size)
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)

  $linePen.Dispose(); $wbrush.Dispose(); $brush.Dispose()
  $paper.Dispose(); $bgPath.Dispose(); $g.Dispose(); $bmp.Dispose()
  Write-Output ("生成 " + $file)
}
Write-Output "完成：请刷新扩展以加载新图标。"
