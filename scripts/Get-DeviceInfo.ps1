# Get-DeviceInfo.ps1 - Extract Hardware & System Specifications and Generate 1D Linear Barcodes (Code 128)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue

# 1. Computer Name
$computerName = $env:COMPUTERNAME

# 2. Serial Number (from BIOS or BaseBoard)
$serial = ""
try {
    $bios = Get-CimInstance Win32_BIOS -ErrorAction SilentlyContinue
    if ($bios -and $bios.SerialNumber) {
        $serial = $bios.SerialNumber.Trim()
    }
} catch {}

if ([string]::IsNullOrWhiteSpace($serial) -or $serial -match "Default|To be filled|None|System|0123456789") {
    try {
        $bb = Get-CimInstance Win32_BaseBoard -ErrorAction SilentlyContinue
        if ($bb -and $bb.SerialNumber) {
            $serial = $bb.SerialNumber.Trim()
        }
    } catch {}
}
if ([string]::IsNullOrWhiteSpace($serial)) {
    $serial = "UNKNOWN-SN"
}

# 3. OS Version
$osName = "Windows"
try {
    $os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
    if ($os -and $os.Caption) {
        $osName = $os.Caption.Replace("Microsoft ", "").Trim()
    }
} catch {}

# 4. RAM
$ramStr = "N/A"
try {
    $ramModules = Get-CimInstance Win32_PhysicalMemory -ErrorAction SilentlyContinue
    if ($ramModules) {
        $totalBytes = ($ramModules | Measure-Object -Property Capacity -Sum).Sum
        $ramGB = [Math]::Round($totalBytes / 1GB)
        $ramStr = "$ramGB GB"
    }
} catch {}

# 5. Hard Disk / Storage
$diskStr = "N/A"
try {
    $disks = Get-CimInstance Win32_DiskDrive -ErrorAction SilentlyContinue
    if ($disks) {
        $diskList = @()
        foreach ($d in $disks) {
            $szGB = [Math]::Round($d.Size / 1GB)
            if ($szGB -gt 0) {
                if ($szGB -ge 900) {
                    $szStr = "$([Math]::Round($szGB / 1024)) TB"
                } else {
                    $szStr = "$szGB GB"
                }
                $diskList += "$szStr HDD"
            }
        }
        if ($diskList.Count -gt 0) {
            $diskStr = $diskList -join " + "
        }
    }
} catch {}

# 6. Active IP & MAC Address
$ipAddress = "---"
$macAddress = "---"
try {
    $activeNet = Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' -and $_.Virtual -ne $true } | Select-Object -First 1
    if (-not $activeNet) {
        $activeNet = Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' } | Select-Object -First 1
    }
    if ($activeNet) {
        $macAddress = ($activeNet.MacAddress -replace "-", ":").ToUpper()
        $ipObj = Get-NetIPAddress -InterfaceIndex $activeNet.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "169.254*" } | Select-Object -First 1
        if ($ipObj) {
            $ipAddress = $ipObj.IPAddress
        }
    }
} catch {
    try {
        $wmiNet = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "IPEnabled = True" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($wmiNet) {
            $ipAddress = ($wmiNet.IPAddress | Select-Object -First 1)
            $macAddress = $wmiNet.MACAddress
        }
    } catch {}
}

# Compact 1D Barcode Specs Payload (Code 128 friendly: PC*SERIAL*RAM*HDD*IP)
$cleanRam = $ramStr.Replace(" ", "")
$cleanDisk = $diskStr.Replace(" ", "")
$specs1DPayload = "PC*$serial*$cleanRam*$cleanDisk*$ipAddress"

# Console Output
Write-Host ""
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "          DEVICE HARDWARE & SYSTEM INFO             " -ForegroundColor Yellow
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " 1. Computer Name : $computerName" -ForegroundColor White
Write-Host " 2. Serial Number : $serial" -ForegroundColor Green
Write-Host " 3. OS Version    : $osName" -ForegroundColor White
Write-Host " 4. RAM           : $ramStr" -ForegroundColor Yellow
Write-Host " 5. Storage (HDD) : $diskStr" -ForegroundColor Yellow
Write-Host " 6. IP Address    : $ipAddress" -ForegroundColor Cyan
Write-Host " 7. MAC Address   : $macAddress" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " 1D LINEAR BARCODE (Code 128): " -ForegroundColor Magenta
Write-Host " Serial : $serial" -ForegroundColor White
Write-Host " Specs  : $specs1DPayload" -ForegroundColor White
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""

$summaryText = @"
=====================================================
DEVICE SPECIFICATIONS REPORT
=====================================================
Computer Name : $computerName
Serial Number : $serial
OS Version    : $osName
RAM           : $ramStr
Storage (HDD) : $diskStr
IP Address    : $ipAddress
MAC Address   : $macAddress
Barcode Code  : $specs1DPayload
Scan Date     : $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
=====================================================
"@

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $scriptDir) { $scriptDir = (Get-Location).Path }

# Save Text Report
try {
    $reportFile = Join-Path $scriptDir "Device_${computerName}.txt"
    $summaryText | Out-File -FilePath $reportFile -Encoding ascii
    Write-Host "[OK] Report text file saved: $reportFile" -ForegroundColor Green
} catch {}

# Save JSON Report
try {
    $jsonObj = [PSCustomObject]@{
        type = "PCINFO"
        computer_name = $computerName
        serial_number = $serial
        os_version = $osName
        ram = $ramStr
        hard_disk = $diskStr
        ip_address = $ipAddress
        mac_address = $macAddress
        payload = $specs1DPayload
        date = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
    }
    $jsonFile = Join-Path $scriptDir "Device_${computerName}.json"
    $jsonObj | ConvertTo-Json | Out-File -FilePath $jsonFile -Encoding ascii
    Write-Host "[OK] Report JSON file saved: $jsonFile" -ForegroundColor Green
} catch {}

# Copy Serial to clipboard
try {
    [System.Windows.Forms.Clipboard]::SetText($serial)
    Write-Host "[OK] Serial Number ($serial) copied to clipboard!" -ForegroundColor Green
} catch {}

# Generate 1D LINEAR BARCODES HTML
try {
    $jsBarcodePath = Join-Path $scriptDir "jsbarcode.min.js"
    $jsContent = ""
    if (Test-Path $jsBarcodePath) {
        $jsContent = [System.IO.File]::ReadAllText($jsBarcodePath)
    }

    $htmlFile = Join-Path $scriptDir "Device_${computerName}_Barcode.html"
    
    $template = @'
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>1D Linear Barcode - __COMPUTER_NAME__</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background: #0b1120;
            color: #f8fafc;
            margin: 0;
            padding: 24px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 95vh;
        }
        .container {
            max-width: 860px;
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
        .card {
            background: #1e293b;
            border: 2px solid #0284c7;
            border-radius: 20px;
            padding: 24px 28px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.5);
            text-align: center;
        }
        .badge {
            background: #0284c7;
            color: #ffffff;
            font-weight: bold;
            font-size: 13px;
            padding: 5px 16px;
            border-radius: 9999px;
            display: inline-block;
            margin-bottom: 10px;
        }
        h1 {
            color: #38bdf8;
            margin: 0 0 6px 0;
            font-size: 22px;
            font-weight: 800;
        }
        p.subtitle {
            color: #94a3b8;
            font-size: 13px;
            margin: 0 0 16px 0;
        }
        .barcode-box {
            background: #ffffff;
            padding: 16px 20px;
            border-radius: 14px;
            margin: 10px 0;
            box-shadow: 0 4px 20px rgba(0,0,0,0.4);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow-x: auto;
        }
        svg {
            display: block;
            margin: 0 auto;
        }
        .section-label {
            color: #38bdf8;
            font-weight: bold;
            font-size: 13.5px;
            text-align: left;
            margin: 14px 0 4px 0;
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .specs-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px 16px;
            background: #0f172a;
            padding: 14px 18px;
            border-radius: 12px;
            font-size: 12px;
            margin-top: 14px;
            border: 1px solid #334155;
            text-align: left;
        }
        .spec-item {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
            border-bottom: 1px solid #1e293b;
        }
        .spec-label {
            color: #94a3b8;
            font-weight: 600;
        }
        .spec-val {
            color: #38bdf8;
            font-family: Consolas, monospace;
            font-weight: 700;
        }
        .instruction {
            background: #0284c715;
            border: 1px solid #0284c740;
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 12px;
            color: #38bdf8;
            margin-top: 14px;
            line-height: 1.6;
            text-align: right;
            direction: rtl;
        }
    </style>
    <script src="jsbarcode.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="badge">1D LINEAR LASER BARCODE (Code 128) &#x26A1;</div>
            <h1>&#x0628;&#x0627;&#x0631;&#x0643;&#x0648;&#x062F; &#x062E;&#x0637;&#x0648;&#x0637; &#x0637;&#x0648;&#x0644;&#x064A;&#x0629; &#x0644;&#x0642;&#x0627;&#x0631;&#x0626; &#x0627;&#x0644;&#x0644;&#x064A;&#x0632;&#x0631; &#x0627;&#x0644;&#x0639;&#x0627;&#x062F;&#x064A;</h1>
            <p class="subtitle">
                &#x0648;&#x062C;&#x0651;&#x0647; &#x062E;&#x0637; &#x0644;&#x064A;&#x0632;&#x0631; &#x0627;&#x0644;&#x0633;&#x0643;&#x0627;&#x0646;&#x0631; &#x0646;&#x062D;&#x0648; &#x0627;&#x0644;&#x0628;&#x0627;&#x0631;&#x0643;&#x0648;&#x062F; &#x0623;&#x062F;&#x0646;&#x0627;&#x0647; &#x0644;&#x0642;&#x0631;&#x0627;&#x0621;&#x062A;&#x0647; &#x0641;&#x0648;&#x0631;&#x0627;&#x064B;
            </p>

            <!-- 1. Serial Number Barcode -->
            <div class="section-label">
                <span>&#x25B6; 1. &#x0628;&#x0627;&#x0631;&#x0643;&#x0648;&#x062F; &#x0627;&#x0644;&#x0633;&#x064A;&#x0631;&#x064A;&#x0627;&#x0644; &#x0646;&#x0645;&#x0628;&#x0631; (Serial Number) - &#x0633;&#x0647;&#x0644; &#x0648;&#x0633;&#x0631;&#x064A;&#x0639; &#x062C;&#x062F;&#x0627;&#x064B;:</span>
            </div>
            <div class="barcode-box">
                <svg id="barcode-serial"></svg>
            </div>

            <!-- 2. Full Specs Barcode -->
            <div class="section-label">
                <span>&#x25B6; 2. &#x0628;&#x0627;&#x0631;&#x0643;&#x0648;&#x062F; &#x0627;&#x0644;&#x0645;&#x0648;&#x0627;&#x0635;&#x0641;&#x0627;&#x062A; &#x0627;&#x0644;&#x0643;&#x0627;&#x0645;&#x0644;&#x0629; (Full Specs) - &#x062E;&#x0637;&#x0648;&#x0637; &#x0639;&#x0631;&#x064A;&#x0636;&#x0629;:</span>
            </div>
            <div class="barcode-box">
                <svg id="barcode-specs"></svg>
            </div>

            <div class="instruction">
                &#x2705; <strong>&#x0646;&#x0635;&#x064A;&#x062D;&#x0629; &#x0644;&#x0644;&#x0641;&#x0646;&#x064A;:</strong> &#x0642;&#x0627;&#x0631;&#x0626; &#x0627;&#x0644;&#x0644;&#x064A;&#x0632;&#x0631; (1D) &#x064A;&#x0642;&#x0631;&#x0623; &#x0628;&#x0627;&#x0631;&#x0643;&#x0648;&#x062F; &#x0627;&#x0644;&#x0633;&#x064A;&#x0631;&#x064A;&#x0627;&#x0644; (&#x0631;&#x0642;&#x0645; 1) &#x0641;&#x064A; &#x062C;&#x0632;&#x0621; &#x0645;&#x0646; &#x0627;&#x0644;&#x062B;&#x0627;&#x0646;&#x064A;&#x0629;. &#x0648;&#x0644;&#x0625;&#x062F;&#x0631;&#x0627;&#x062C; &#x0628;&#x0627;&#x0642;&#x064A; &#x0627;&#x0644;&#x0645;&#x0648;&#x0627;&#x0635;&#x0641;&#x0627;&#x062A; &#x062F;&#x0641;&#x0639;&#x0629; &#x0648;&#x0627;&#x062D;&#x062F;&#x0629;&#x060C; &#x064A;&#x0645;&#x0643;&#x0646;&#x0643; &#x0645;&#x0633;&#x062D; &#x0628;&#x0627;&#x0631;&#x0643;&#x0648;&#x062F; &#x0627;&#x0644;&#x0645;&#x0648;&#x0627;&#x0635;&#x0641;&#x0627;&#x062A; (&#x0631;&#x0642;&#x0645; 2) &#x0623;&#x0648; &#x0627;&#x0644;&#x0636;&#x0631;&#x0628; &#x0639;&#x0644;&#x0649; &#x0632;&#x0631; <strong>"&#x0627;&#x0633;&#x062A;&#x064A;&#x0631;&#x0627;&#x062F; &#x0645;&#x0648;&#x0627;&#x0635;&#x0641;&#x0627;&#x062A; &#x0645;&#x0646; &#x0641;&#x0644;&#x0627;&#x0634;&#x0629; / &#x0645;&#x0644;&#x0641;"</strong> &#x0628;&#x0627;&#x0644;&#x0628;&#x0631;&#x0646;&#x0627;&#x0645;&#x062C;.
            </div>

            <!-- Specs Grid -->
            <div class="specs-grid">
                <div class="spec-item"><span class="spec-label">Computer Name (&#x0627;&#x0633;&#x0645; &#x0627;&#x0644;&#x062C;&#x0647;&#x0627;&#x0632;):</span><span class="spec-val">__COMPUTER_NAME__</span></div>
                <div class="spec-item"><span class="spec-label">Serial Number (&#x0627;&#x0644;&#x0633;&#x064A;&#x0631;&#x064A;&#x0627;&#x0644;):</span><span class="spec-val" style="color:#10b981;">__SERIAL__</span></div>
                <div class="spec-item"><span class="spec-label">OS Version (&#x0627;&#x0644;&#x0648;&#x064A;&#x0646;&#x062F;&#x0648;&#x0632;):</span><span class="spec-val">__OS_NAME__</span></div>
                <div class="spec-item"><span class="spec-label">RAM (&#x0627;&#x0644;&#x0631;&#x0627;&#x0645;&#x0627;&#x062A;):</span><span class="spec-val">__RAM__</span></div>
                <div class="spec-item"><span class="spec-label">Storage (&#x0627;&#x0644;&#x0647;&#x0627;&#x0631;&#x062F;):</span><span class="spec-val">__DISK__</span></div>
                <div class="spec-item"><span class="spec-label">IP Address (&#x0627;&#x0644;&#x0634;&#x0628;&#x0643;&#x0629;):</span><span class="spec-val">__IP__</span></div>
                <div class="spec-item" style="grid-column: span 2;"><span class="spec-label">MAC Address (&#x0627;&#x0644;&#x0645;&#x0627;&#x0643;):</span><span class="spec-val">__MAC__</span></div>
            </div>
        </div>
    </div>

    <script id="inline-jsbarcode">
        /*INLINE_JSBARCODE*/
    </script>
    <script>
        function renderBarcodes() {
            if (typeof JsBarcode === 'undefined') {
                setTimeout(renderBarcodes, 200);
                return;
            }

            try {
                // 1. Serial Number Barcode (Code 128)
                JsBarcode("#barcode-serial", "__SERIAL__", {
                    format: "CODE128",
                    width: 2.8,
                    height: 80,
                    displayValue: true,
                    fontSize: 18,
                    font: "Consolas",
                    background: "#ffffff",
                    lineColor: "#000000",
                    margin: 10
                });
            } catch (e) { console.error(e); }

            try {
                // 2. Full Specs Barcode (Code 128)
                JsBarcode("#barcode-specs", "__SPECS_PAYLOAD__", {
                    format: "CODE128",
                    width: 1.8,
                    height: 75,
                    displayValue: true,
                    fontSize: 12,
                    font: "Consolas",
                    background: "#ffffff",
                    lineColor: "#000000",
                    margin: 8
                });
            } catch (e) { console.error(e); }
        }

        renderBarcodes();
    </script>
</body>
</html>
'@

    # Safe placeholder replacement without PowerShell regex or variable interpolation!
    $htmlContent = $template.Replace("__COMPUTER_NAME__", $computerName)
    $htmlContent = $htmlContent.Replace("__SERIAL__", $serial)
    $htmlContent = $htmlContent.Replace("__OS_NAME__", $osName)
    $htmlContent = $htmlContent.Replace("__RAM__", $ramStr)
    $htmlContent = $htmlContent.Replace("__DISK__", $diskStr)
    $htmlContent = $htmlContent.Replace("__IP__", $ipAddress)
    $htmlContent = $htmlContent.Replace("__MAC__", $macAddress)
    $htmlContent = $htmlContent.Replace("__SPECS_PAYLOAD__", $specs1DPayload)
    
    # Safely inject JsBarcode source code using string replace (Zero variable evaluation!)
    if ($jsContent) {
        $htmlContent = $htmlContent.Replace("/*INLINE_JSBARCODE*/", $jsContent)
    }

    [System.IO.File]::WriteAllText($htmlFile, $htmlContent, [System.Text.Encoding]::UTF8)
    Write-Host "[OK] 1D Linear Barcode page created: $htmlFile" -ForegroundColor Green
    
    Start-Process $htmlFile
} catch {
    Write-Host "Note: Could not open browser." -ForegroundColor Yellow
}
