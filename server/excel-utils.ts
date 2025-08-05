import * as XLSX from 'xlsx';

export interface ExcelRow {
  [key: string]: any;
}

export function parseExcelFile(buffer: Buffer): ExcelRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Convert to JSON with header row
  const data = XLSX.utils.sheet_to_json(worksheet, { 
    header: 1,
    defval: '',
    raw: false
  });

  if (data.length === 0) {
    throw new Error('Excel file is empty');
  }

  // Get headers from first row
  const headers = data[0] as string[];
  const rows = data.slice(1) as any[][];

  // Convert to object array
  return rows.map(row => {
    const obj: ExcelRow = {};
    headers.forEach((header, index) => {
      obj[header] = row[index] || '';
    });
    return obj;
  }).filter(row => {
    // Filter out empty rows
    return Object.values(row).some(value => value !== '');
  });
}

export function createExcelTemplate(headers: string[], sampleData: ExcelRow[]): Buffer {
  const data = [headers, ...sampleData.map(row => headers.map(h => row[h] || ''))];
  const worksheet = XLSX.utils.aoa_to_sheet(data);
  
  // Set column widths
  const colWidths = headers.map(() => ({ width: 20 }));
  worksheet['!cols'] = colWidths;
  
  // Create workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
  
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

export function validateExcelData(data: ExcelRow[], requiredFields: string[]): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (data.length === 0) {
    errors.push('No data rows found in Excel file');
    return { isValid: false, errors, warnings };
  }

  // Check if all required fields are present in headers
  const firstRow = data[0];
  const headers = Object.keys(firstRow);
  
  const missingFields = requiredFields.filter(field => !headers.includes(field));
  if (missingFields.length > 0) {
    errors.push(`Missing required columns: ${missingFields.join(', ')}`);
  }

  // Validate each row
  data.forEach((row, index) => {
    const rowNumber = index + 2; // +2 because Excel starts at 1 and we skip header
    
    requiredFields.forEach(field => {
      if (!row[field] || row[field].toString().trim() === '') {
        errors.push(`Row ${rowNumber}: Missing required field '${field}'`);
      }
    });

    // Validate specific field formats
    if (row['Amount']) {
      const amount = parseFloat(row['Amount']);
      if (isNaN(amount) || amount <= 0) {
        errors.push(`Row ${rowNumber}: Invalid amount value`);
      }
    }

    // Validate date formats
    ['Issue Date', 'Due Date', 'Invoice Date', 'Payment Due Date'].forEach(dateField => {
      if (row[dateField] && row[dateField] !== '') {
        const date = new Date(row[dateField]);
        if (isNaN(date.getTime())) {
          errors.push(`Row ${rowNumber}: Invalid date format in '${dateField}'. Use YYYY-MM-DD format`);
        }
      }
    });

    // Validate status values
    if (row['Status']) {
      const validClientStatuses = ['paid', 'pending', 'overdue'];
      const validVendorStatuses = ['paid', 'approved', 'pending'];
      const status = row['Status'].toLowerCase();
      
      // Check if it's a valid status for either client or vendor
      if (!validClientStatuses.includes(status) && !validVendorStatuses.includes(status)) {
        warnings.push(`Row ${rowNumber}: Unexpected status value '${row['Status']}'. Will be set to 'pending'`);
      }
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}