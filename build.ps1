$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem
$src=Join-Path $PSScriptRoot 'extension'
$dist=Join-Path $PSScriptRoot 'dist'
[void](New-Item -Type Directory -Force -Path $dist)
$m=Get-Content -Raw -LiteralPath "$src/manifest.json" | ConvertFrom-Json
$gh='https://github.com/MoTem/GlideWASD/releases'
$gecko=$m.browser_specific_settings.gecko
$next=[version]$m.version
$version="$($next.Major).$($next.Minor).$($next.Build+1)"
foreach($channel in 'store','github'){
  if($channel -eq 'github'){
    $m.version=$version
    $gecko | Add-Member update_url "$gh/latest/download/updates.json"
  }
  $zip=[IO.Compression.ZipFile]::Open("$dist/$channel-$($m.version).zip",'Create')
  try {
    foreach($file in Get-ChildItem $src -File -Recurse){
      if($file.Name -eq 'manifest.json'){continue}
      $relative=[IO.Path]::GetRelativePath($src,$file.FullName).Replace('\','/')
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$relative)
    }
    $entry=$zip.CreateEntry('manifest.json')
    $writer=[IO.StreamWriter]::new($entry.Open(),[Text.UTF8Encoding]::new($false))
    $writer.WriteLine(($m|ConvertTo-Json -Depth 12))
    $writer.Dispose()
  }finally{$zip.Dispose()}
}
$info=@{version=$version;update_link="$gh/download/v$version/glidewasd-$version.xpi";applications=@{gecko=@{strict_min_version=$gecko.strict_min_version}}}
@{addons=@{($gecko.id)=@{updates=@($info)}}}|ConvertTo-Json -Depth 12|Set-Content "$dist/updates.json" -Encoding utf8NoBOM
