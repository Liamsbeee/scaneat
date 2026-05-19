; ScanEat Printer Bridge — Inno Setup installer
; Build with: ISCC.exe installer.iss
; Produces:   Output\scaneat-printer-bridge-setup.exe

[Setup]
AppId={{F8E5B57E-5D5A-4F7B-9A6B-1F2C5B8E0D11}
AppName=ScanEat Printer Bridge
AppVersion=1.0.0
AppPublisher=ScanEat
DefaultDirName={userpf}\ScanEatBridge
DefaultGroupName=ScanEat
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
OutputBaseFilename=scaneat-printer-bridge-setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64
MinVersion=6.1sp1
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\scaneat-printer-bridge.exe

[Languages]
Name: "french"; MessagesFile: "compiler:Languages\French.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Files]
Source: "..\dist\scaneat-printer-bridge.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "icon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\ScanEat Printer Bridge"; Filename: "{app}\scaneat-printer-bridge.exe"; IconFilename: "{app}\icon.ico"
Name: "{userstartup}\ScanEat Printer Bridge"; Filename: "{app}\scaneat-printer-bridge.exe"; IconFilename: "{app}\icon.ico"; Tasks: autostart

[Tasks]
Name: autostart; Description: "Demarrer ScanEat Bridge au demarrage de Windows"; Flags: checkedonce

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "ScanEatBridge"; ValueData: """{app}\scaneat-printer-bridge.exe"""; Flags: uninsdeletevalue; Tasks: autostart

[Run]
Filename: "{app}\scaneat-printer-bridge.exe"; Description: "Lancer ScanEat Bridge"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"
