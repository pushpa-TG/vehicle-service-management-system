const { spawn } = require('child_process');
const path = require('path');

const nodeExe = process.execPath;
const serverDir = path.join(__dirname, 'server');
const clientDir = path.join(__dirname, 'client');

console.log('============================================================');
console.log('  Starting AutoCare Pro - Vehicle Service Management System');
console.log('============================================================');

// 1. Start Backend Server (Port 5000)
const backend = spawn(nodeExe, ['server.js'], {
  cwd: serverDir,
  stdio: 'inherit'
});

// 2. Start Frontend Server (Port 5173)
const frontend = spawn(nodeExe, ['devServer.cjs'], {
  cwd: clientDir,
  stdio: 'inherit'
});

// 3. Automatically open http://localhost:5173 in default browser after 2 seconds
setTimeout(() => {
  console.log('\n[READY] Open this link in your browser -> http://localhost:5173\n');
  if (process.platform === 'win32') {
    spawn('cmd.exe', ['/c', 'start', 'http://localhost:5173'], { stdio: 'ignore' });
  }
}, 2000);

process.on('SIGINT', () => {
  backend.kill();
  frontend.kill();
  process.exit(0);
});
