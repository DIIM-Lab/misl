$root='D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites'
$base='C:/Users/Sheng/.codex/generated_images/01a23a49-08e0-7350-b0a8-efed1a29663f'
$page=Join-Path $root 'digital-twin/index.html'
$html=[IO.File]::ReadAllText($page)
$items=@(
 @{File='exec-93761b1f-ddad-44e7-b0f4-7f2c56b148b5.png'; Name='human-twin-concept.jpg'; Old='../projects/human-twin-modeling/images/modeling/hero.png'},
 @{File='exec-6f1853d3-e7da-4a57-9f83-330933a84355.png'; Name='process-twin-concept.jpg'; Old='../projects/cloud-process-twin/images/cloud-twin.png'},
 @{File='exec-9afbb021-fd3a-4424-ac49-56685ee92764.png'; Name='product-twin-concept.jpg'; Old='../projects/supersystem-product-twin/images/vehicle-and-camper.png'}
)
foreach($item in $items) {
 if (-not (Test-Path -LiteralPath (Join-Path $base $item.File)) -or -not $html.Contains($item.Old) -or (Test-Path -LiteralPath (Join-Path $root ('assets/images/'+$item.Name)))) { throw 'Source, page, or destination check failed; no changes made.' }
}
Add-Type -AssemblyName System.Drawing
$codec=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
foreach($item in $items) {
 $im=[System.Drawing.Image]::FromFile((Join-Path $base $item.File))
 try { $ep=New-Object System.Drawing.Imaging.EncoderParameters(1); $ep.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality,[long]85); $im.Save((Join-Path $root ('assets/images/'+$item.Name)),$codec,$ep); $ep.Dispose() } finally { $im.Dispose() }
 $index=$html.IndexOf($item.Old,[StringComparison]::Ordinal)
 $html=$html.Remove($index,$item.Old.Length).Insert($index,('../assets/images/'+$item.Name))
}
[IO.File]::WriteAllText($page,$html,[Text.UTF8Encoding]::new($false))
foreach($item in $items) { Get-Item (Join-Path $root ('assets/images/'+$item.Name)) | Select-Object Name,Length }
