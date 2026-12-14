<div align="center">

# 🖥️ IT Asset Desk — Desktop App

**Enterprise Desktop Application for IT Asset Tagging, Zebra Thermal Barcode Printing & Maintenance Ticketing**

[![Electron](https://img.shields.io/badge/Electron-34-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-6.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

Part of the [**IT Asset Desk**](https://github.com/it-asset-desk) suite • Works seamlessly with [**backend-api**](https://github.com/it-asset-desk/backend-api)

</div>

---

## 📋 Overview

**IT Asset Desk — Desktop App** is a Windows desktop application built with **Electron**, **React**, and **TypeScript** for IT departments and maintenance teams. It streamlines hardware inventory registration, generates and prints Arabic/English thermal barcode labels directly to **Zebra LP 2824 Plus** (and ZPL-compatible) printers, tracks maintenance fault tickets via barcode scanners, and exports comprehensive inventory and maintenance reports.

---

## ✨ Key Features

- **🏷️ Device Registration & Service Tagging**
  - Register desktops, laptops, printers, and network equipment with full hardware specs, IP/MAC addresses, department, building, and floor locations.
  - Automatic unique Service Tag & barcode generation (`JsBarcode`).
  - Hardware info helper scripts (`scripts/Get-DeviceInfo.ps1`) for rapid workstation auditing.
- **🖨️ Direct Thermal Label Printing (ZPL + Arabic Support)**
  - Live interactive label preview (`LabelPreview`) before printing.
  - Native raw ZPL generation (`src/main/zpl.ts`) with full Arabic RTL bitmap rendering (`scripts/render-arabic-zpl.ps1`) and raw Windows spooler printing (`scripts/print-raw.ps1`).
  - Quick label reprinting directly from the device history table.
- **🔧 Faults & Maintenance Ticketing**
  - Scan any device barcode (`FaultScannerCard`) to immediately pull up device specs and open/update maintenance tickets.
  - Track ticket lifecycle statuses, technician notes, and repair history.
- **📊 Reports & Excel Export**
  - Dedicated Inventory and Faults reporting dashboards with multi-criteria filtering, building-level accordion summaries, and statistics cards.
  - Print-ready report layouts (`PrintableReportLayout`) and one-click Excel (`.xlsx`) exports.
- **🔐 Role-Based Access & Multi-Workstation Sync**
  - User authentication and role management (`LoginScreen`, `UsersTab`).
  - Connects over LAN to the central [**IT Asset Desk Backend API**](https://github.com/it-asset-desk/backend-api) with local SQLite (`sql.js`) fallback and live server log inspection.

---

## 🏗️ Project Structure

```text
desktop-app/
├── public/                     # App icons & static assets
├── scripts/                    # PowerShell raw ZPL printing & Arabic label rendering scripts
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
│   ├── preload/                # Secure Electron contextBridge preload script
│   │   └── preload.ts
│   ├── renderer/               # React + TypeScript + Tailwind UI
│   │   ├── components/
│   │   │   ├── device-form/    # Device identity, hardware/network specs, location picker
│   │   │   ├── faults/         # Barcode scanner card, matched device, ticket form & table
│   │   │   ├── history/        # Device history table, filters & reprint modal
│   │   │   ├── reports/        # Inventory & faults analytics, printable layouts
│   │   │   └── common/         # Alerts, loading overlay, server logs modal
│   │   └── utils/              # Canvas label renderer, scanner helper, web polyfill
│   ├── config.ts
│   └── types.ts
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `v18+` (recommended `v20+`)
- **npm** `v9+`
- **Windows 10/11** (for Electron `.exe` builds and Zebra ZPL raw printing)
- *(Optional)* [**backend-api**](https://github.com/it-asset-desk/backend-api) running on your LAN server for multi-workstation sync

### Installation

```bash
git clone https://github.com/it-asset-desk/desktop-app.git
cd desktop-app
npm install
```

### Development

```bash
npm run dev
```

### Production Build (Windows Installer & Portable `.exe`)

```bash
npm run build:exe
```

The compiled installer (NSIS) and portable executable will be generated in the `release/` directory.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Desktop Shell** | Electron 34, Electron Builder |
| **Frontend UI** | React 19, TypeScript 5.7, Tailwind CSS, Lucide Icons |
| **Build Tooling** | Vite 6, `vite-plugin-electron` |
| **Barcodes & Exports** | `jsbarcode`, SheetJS (`xlsx`), PowerShell ZPL Renderer |
| **Local Persistence** | `sql.js` (SQLite WebAssembly) |

---

## 🔗 Related Repositories

- [**backend-api**](https://github.com/it-asset-desk/backend-api) — Central TypeScript + Express + SQLite LAN Backend Server
- [**IT Asset Desk Organization**](https://github.com/it-asset-desk) — Overview & architecture documentation
