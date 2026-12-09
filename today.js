// today.js
// Prints today's date and a PowerShell tip

const today = new Date();
const formattedDate = today.toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});

console.log('Today\'s Date:', formattedDate);
console.log('\n--- PowerShell Tip ---');
console.log('Tip: You can pipe command output to Export-Csv to save results as a CSV file.');
console.log('Example: Get-Process | Select-Object Name, CPU | Export-Csv processes.csv');