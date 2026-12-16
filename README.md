# IT Asset Desk: Desktop App

Windows desktop client built with Electron, React 19, and TypeScript for registering IT hardware, printing Arabic/English thermal barcode labels on Zebra ZPL printers, and tracking maintenance tickets.

Part of the [IT Asset Desk](https://github.com/it-asset-desk) organization. Connects over LAN to [`backend-api`](https://github.com/it-asset-desk/backend-api) with a local SQLite (`sql.js`) fallback.

## Features

### Device registration and service tagging

- Registers desktops, laptops, printers, and network devices with hardware specs, IP/MAC addresses, department, building, and floor locations.
- Generates unique service tags and barcodes using `jsbarcode`.
- Includes PowerShell helper scripts (`scripts/Get-DeviceInfo.ps1` and `scripts/Get-DeviceInfo.bat`) to collect workstation hardware details.

### Zebra thermal label printing (ZPL + Arabic RTL)

- Shows a live label preview (`LabelPreview`) before sending to the printer.
- Generates raw ZPL commands (`src/main/zpl.ts`) with Arabic RTL bitmap rendering (`scripts/render-arabic-zpl.ps1`) and raw Windows spooler output (`scripts/print-raw.ps1`) tested on Zebra LP 2824 Plus printers.
- Supports reprinting labels directly from the device history table.

### Maintenance ticketing

- Reads a scanned barcode (`FaultScannerCard`) to look up the matching device and open or update a repair ticket.
- Stores ticket status, technician notes, and repair history.

### Reports and exports

- Filters inventory and fault tables by building, department, or status with summary counts.
- Provides a print layout (`PrintableReportLayout`) and Excel (`.xlsx`) export via SheetJS.

### Users and LAN sync

- Supports user login and role management (`LoginScreen`, `UsersTab`).
- Syncs with the central LAN server (`src/main/serverClient.ts`), falls back to local `sql.js` storage when offline, and exposes server logs inside the app.

## Project structure

```text
desktop-app/
├── public/                     # App icons and static assets
├── scripts/                    # PowerShell ZPL printing, Arabic rendering, and hardware audit scripts
│   ├── print-raw.ps1
│   ├── render-arabic-zpl.ps1
│   ├── Get-DeviceInfo.ps1
│   └── Get-DeviceInfo.bat
├── src/
│   ├── main/                   # Electron main process (IPC, ZPL, printer, LAN client, local DB)
│   │   ├── main.ts
│   │   ├── db.ts
│   │   ├── printer.ts
│   │   ├── zpl.ts
│   │   ├── serverClient.ts
│   │   └── serverLogger.ts
│   ├── preload/                # Electron contextBridge preload script
│   │   └── preload.ts
│   ├── renderer/               # React + TypeScript + Tailwind UI
│   │   ├── components/
│   │   │   ├── device-form/    # Device identity, hardware/network specs, location picker
│   │   │   ├── faults/         # Barcode scanner card, matched device, ticket form and table
│   │   │   ├── history/        # Device history table, filters, reprint modal
│   │   │   ├── reports/        # Inventory and fault tables, printable layouts
│   │   │   └── common/         # Alerts, loading overlay, server logs modal
│   │   └── utils/              # Canvas label renderer, scanner helper, web polyfill
│   ├── config.ts
│   └── types.ts
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

## Getting started

### Prerequisites

- Node.js 18+ (20+ recommended) and npm 9+
- Windows 10 or 11 for `.exe` builds and raw Zebra ZPL printing
- Optional: [`backend-api`](https://github.com/it-asset-desk/backend-api) running on a LAN machine for multi-workstation sync

### Install and run

```bash
git clone https://github.com/it-asset-desk/desktop-app.git
cd desktop-app
npm install
npm run dev
```

### Build Windows installer and portable executable

```bash
npm run build:exe
```

Electron Builder writes the NSIS installer and portable `.exe` to `release/`.

## Tech stack

| Layer | Technologies |
| :--- | :--- |
| Desktop shell | Electron 34, `electron-builder` |
| UI | React 19, TypeScript 5.7, Tailwind CSS 3.4, `lucide-react` |
| Build | Vite 6, `vite-plugin-electron` |
| Barcodes and exports | `jsbarcode`, `xlsx`, PowerShell ZPL scripts |
| Local storage | `sql.js` |

## Related repositories

- [`backend-api`](https://github.com/it-asset-desk/backend-api) (TypeScript + Express + SQLite LAN server)
- [IT Asset Desk organization](https://github.com/it-asset-desk)
