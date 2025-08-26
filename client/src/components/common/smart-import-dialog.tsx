// Universal Smart Import Dialog Component
import { toast } from "@/hooks/use-toast";

export interface SmartImportDialogOptions {
  entityType: string;
  validCount: number;
  errorCount: number;
  totalCount: number;
  validData: any[];
  errorMessages: string[];
  onImport: (data: any[]) => void;
}

export const showSmartImportDialog = (
  entityType: string,
  validCount: number,
  errorCount: number,
  totalCount: number,
  validData: any[],
  errorMessages: string[],
  onImport: (data: any[]) => void
) => {
  const partialPopup = document.createElement('div');
  partialPopup.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;';
  
  const hasValidData = validCount > 0;
  const summaryColor = hasValidData ? '#059669' : '#dc2626';
  const summaryIcon = hasValidData ? '⚠️' : '❌';
  const entityName = entityType.charAt(0).toUpperCase() + entityType.slice(1);
  
  partialPopup.innerHTML = `
    <div style="background: white; padding: 24px; border-radius: 8px; max-width: 700px; max-height: 85vh; overflow-y: auto; position: relative;">
      <h3 style="margin: 0 0 16px 0; color: ${summaryColor};">${summaryIcon} ${entityName} Import Summary</h3>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px;">
        <div style="text-align: center; padding: 12px; border: 2px solid #059669; border-radius: 6px; background: #f0fdf4;">
          <div style="font-size: 24px; font-weight: bold; color: #059669;">${validCount}</div>
          <div style="font-size: 12px; color: #065f46;">Valid Records</div>
        </div>
        <div style="text-align: center; padding: 12px; border: 2px solid #dc2626; border-radius: 6px; background: #fef2f2;">
          <div style="font-size: 24px; font-weight: bold; color: #dc2626;">${errorCount}</div>
          <div style="font-size: 12px; color: #7f1d1d;">Invalid Records</div>
        </div>
        <div style="text-align: center; padding: 12px; border: 2px solid #6b7280; border-radius: 6px; background: #f9fafb;">
          <div style="font-size: 24px; font-weight: bold; color: #6b7280;">${totalCount}</div>
          <div style="font-size: 12px; color: #374151;">Total Records</div>
        </div>
      </div>

      ${hasValidData ? `
      <div style="margin-bottom: 16px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 4px;">
        <strong>✅ ${validCount} ${entityType} are ready to import!</strong><br>
        <span style="color: #065f46;">These records passed all validation checks and will be added to the system.</span>
      </div>
      ` : `
      <div style="margin-bottom: 16px; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px;">
        <strong>❌ No valid ${entityType} found</strong><br>
        <span style="color: #7f1d1d;">All ${totalCount} records have validation errors that need to be fixed.</span>
      </div>
      `}

      <div style="margin-bottom: 16px;">
        <h4 style="margin: 0 0 8px 0; color: #dc2626;">Validation Errors (${errorMessages.length} issues):</h4>
        <div style="background: #f9fafb; padding: 12px; border-radius: 4px; max-height: 200px; overflow-y: auto; font-family: monospace; font-size: 12px; white-space: pre-wrap; border: 1px solid #e5e7eb;">${errorMessages.slice(0, 20).join('\n')}${errorMessages.length > 20 ? `\n\n...and ${errorMessages.length - 20} more errors` : ''}</div>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 20px;">
        <small style="color: #6b7280;">Press ESC to cancel</small>
        <div style="display: flex; gap: 8px;">
          <button id="downloadSmartErrors" style="padding: 8px 16px; background: #6366f1; color: white; border: none; border-radius: 4px; cursor: pointer;">📄 Download Error Report</button>
          <button id="cancelSmartPartial" style="padding: 8px 16px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
          ${hasValidData ? `
          <button id="importSmartValid" style="padding: 8px 16px; background: #059669; color: white; border: none; border-radius: 4px; cursor: pointer;">✅ Import ${validCount} Valid Records</button>
          ` : `
          <button id="closeSmartPartial" style="padding: 8px 16px; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
          `}
        </div>
      </div>
    </div>
  `;

  // Close handler
  const closePartialPopup = () => {
    if (document.body.contains(partialPopup)) {
      document.body.removeChild(partialPopup);
    }
    document.removeEventListener('keydown', handlePartialEscKey);
  };

  const handlePartialEscKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      closePartialPopup();
    }
  };

  // Event listeners
  partialPopup.addEventListener('click', (e) => {
    if (e.target === partialPopup) closePartialPopup();
  });

  partialPopup.querySelector('#cancelSmartPartial')?.addEventListener('click', closePartialPopup);
  partialPopup.querySelector('#closeSmartPartial')?.addEventListener('click', closePartialPopup);

  // Download error report
  partialPopup.querySelector('#downloadSmartErrors')?.addEventListener('click', () => {
    downloadSmartErrorReport(entityType, errorMessages, totalCount, validCount, errorCount);
  });

  // Import valid records
  if (hasValidData) {
    partialPopup.querySelector('#importSmartValid')?.addEventListener('click', () => {
      closePartialPopup();
      
      // Import the valid data
      onImport(validData);
      
      toast({
        title: "Partial Import Successful!",
        description: `✅ Imported ${validCount} valid ${entityType}. ${errorCount} records had errors.`,
      });
    });
  }

  document.addEventListener('keydown', handlePartialEscKey);
  document.body.appendChild(partialPopup);
};

const downloadSmartErrorReport = (entityType: string, errorMessages: string[], totalCount: number, validCount: number, errorCount: number) => {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
  const reportContent = [
    `=== TAT FACILITY MANAGEMENT - ${entityType.toUpperCase()} IMPORT ERROR REPORT ===`,
    `Generated: ${new Date().toLocaleString()}`,
    `Entity Type: ${entityType.toUpperCase()}`,
    "",
    "=== SUMMARY ===",
    `Total Records: ${totalCount}`,
    `Valid Records: ${validCount}`,
    `Invalid Records: ${errorCount}`,
    `Success Rate: ${Math.round((validCount / totalCount) * 100)}%`,
    "",
    "=== DETAILED ERRORS ===",
    ...errorMessages,
    "",
    "=== INSTRUCTIONS ===",
    "1. Fix the validation errors listed above",
    "2. Re-upload the corrected CSV file", 
    "3. Only records that pass validation will be imported",
    "",
    "For support, contact TAT Services at tatifmservices@gmail.com"
  ].join("\n");

  const blob = new Blob([reportContent], { type: "text/plain" });
  const url = window.URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = `${entityType}-import-errors-${timestamp}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);

  toast({
    title: "Error Report Downloaded",
    description: `Downloaded detailed error report for ${errorCount} invalid ${entityType}`,
  });
};