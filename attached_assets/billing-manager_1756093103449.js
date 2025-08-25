// Billing Manager for Car Rental Management System
// Handles invoice generation, GST billing, and multi-trip billing

class BillingManager {
    static currentInvoices = [];
    static selectedTrips = [];

    static init() {
        this.loadInvoices();
        this.setupEventListeners();
    }

    static loadInvoices() {
        this.currentInvoices = DataManager.getInvoices();
        this.renderInvoicesTable();
    }

    static setupEventListeners() {
        // Setup any billing-specific event listeners
    }

    static renderInvoicesTable() {
        const tableBody = document.getElementById('invoices-table');
        if (!tableBody) return;

        if (this.currentInvoices.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No invoices generated</td></tr>';
            return;
        }

        const clients = DataManager.getClients();

        tableBody.innerHTML = this.currentInvoices.map(invoice => {
            const client = clients.find(c => c.id === invoice.clientId);
            
            return `
                <tr>
                    <td>
                        <strong>${invoice.invoiceNumber}</strong>
                        <br><small class="text-muted">${formatDate(invoice.invoiceDate)}</small>
                    </td>
                    <td>
                        ${client ? (client.name || client.companyName) : 'Unknown Client'}
                        <br><small class="text-muted">${client ? client.phone : ''}</small>
                    </td>
                    <td>${invoice.trips.length} Trip${invoice.trips.length > 1 ? 's' : ''}</td>
                    <td>
                        <strong>${formatCurrency(invoice.totalAmount)}</strong>
                        <br><small class="text-muted">Before Tax</small>
                    </td>
                    <td>
                        <strong>${formatCurrency(invoice.gstAmount)}</strong>
                        <br><small class="text-muted">GST (${invoice.gstPercent}%)</small>
                    </td>
                    <td>
                        <strong>${formatCurrency(invoice.finalAmount)}</strong>
                        <br><small class="text-success">Final Amount</small>
                    </td>
                    <td>
                        <span class="badge bg-${invoice.status === 'paid' ? 'success' : invoice.status === 'pending' ? 'warning' : 'secondary'}">
                            ${invoice.status?.charAt(0).toUpperCase() + invoice.status?.slice(1)}
                        </span>
                    </td>
                    <td>
                        ${createActionButtons([
                            {
                                class: 'outline-primary',
                                icon: 'eye',
                                onclick: `BillingManager.viewInvoice('${invoice.id}')`,
                                title: 'View Invoice'
                            },
                            {
                                class: 'outline-success',
                                icon: 'envelope',
                                onclick: `BillingManager.emailInvoice('${invoice.id}')`,
                                title: 'Email Invoice'
                            },
                            {
                                class: 'outline-warning',
                                icon: 'edit',
                                onclick: `BillingManager.editInvoice('${invoice.id}')`,
                                title: 'Edit Invoice'
                            }
                        ])}
                    </td>
                </tr>
            `;
        }).join('');
    }

    static showCreateInvoiceModal() {
        console.log('Opening Create Invoice Modal...');
        
        const bookings = DataManager.getBookings();
        const clients = DataManager.getClients();
        const completedBookings = bookings.filter(b => b.status === 'completed' && !b.invoiced);

        if (completedBookings.length === 0) {
            showToast('No completed trips available for invoicing', 'warning');
            return;
        }

        const modalHtml = `
            <div class="modal fade" id="createInvoiceModal" tabindex="-1">
                <div class="modal-dialog modal-xl">
                    <div class="modal-content">
                        <div class="modal-header bg-success text-white">
                            <h5 class="modal-title"><i class="fas fa-plus me-2"></i>Create New Invoice</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="createInvoiceForm">
                                <div class="row mb-4">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label class="form-label">Select Client *</label>
                                            <select class="form-select" id="invoiceClientSelect" onchange="BillingManager.loadClientTrips()" required>
                                                <option value="">Choose a client...</option>
                                                ${clients.map(client => `
                                                    <option value="${client.id}">${client.name || client.companyName}</option>
                                                `).join('')}
                                            </select>
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label class="form-label">GST Percentage</label>
                                            <select class="form-select" id="gstPercent" onchange="BillingManager.calculateInvoiceTotal()">
                                                <option value="0">No GST (0%)</option>
                                                <option value="5">5% GST</option>
                                                <option value="12">12% GST</option>
                                                <option value="18" selected>18% GST</option>
                                                <option value="28">28% GST</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                
                                <div id="clientTripsSection" style="display: none;">
                                    <h6><i class="fas fa-list me-2"></i>Select Trips to Invoice</h6>
                                    <div class="table-responsive mb-3">
                                        <table class="table table-sm table-striped">
                                            <thead>
                                                <tr>
                                                    <th width="40">
                                                        <input type="checkbox" id="selectAllTrips" onchange="BillingManager.toggleAllTrips()">
                                                    </th>
                                                    <th>Trip ID</th>
                                                    <th>Date</th>
                                                    <th>Route</th>
                                                    <th>Vehicle</th>
                                                    <th>Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody id="clientTripsTable">
                                            </tbody>
                                        </table>
                                    </div>
                                    
                                    <div class="row">
                                        <div class="col-md-8">
                                            <div class="mb-3">
                                                <label class="form-label">Invoice Notes</label>
                                                <textarea class="form-control" id="invoiceNotes" rows="3" placeholder="Additional notes for this invoice..."></textarea>
                                            </div>
                                        </div>
                                        <div class="col-md-4">
                                            <div class="card bg-light">
                                                <div class="card-body">
                                                    <h6>Invoice Summary</h6>
                                                    <div class="d-flex justify-content-between">
                                                        <span>Subtotal:</span>
                                                        <span id="invoiceSubtotal">₹0.00</span>
                                                    </div>
                                                    <div class="d-flex justify-content-between">
                                                        <span>GST:</span>
                                                        <span id="invoiceGST">₹0.00</span>
                                                    </div>
                                                    <hr>
                                                    <div class="d-flex justify-content-between fw-bold">
                                                        <span>Total:</span>
                                                        <span id="invoiceTotal">₹0.00</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-success" id="generateInvoiceBtn" onclick="BillingManager.generateInvoice()" disabled>
                                <i class="fas fa-file-invoice me-1"></i>Generate Invoice
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const existingModal = document.getElementById('createInvoiceModal');
        if (existingModal) existingModal.remove();

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('createInvoiceModal'));
        modal.show();

        document.getElementById('createInvoiceModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    static loadClientTrips() {
        const clientId = document.getElementById('invoiceClientSelect').value;
        const clientTripsSection = document.getElementById('clientTripsSection');
        const clientTripsTable = document.getElementById('clientTripsTable');

        if (!clientId) {
            clientTripsSection.style.display = 'none';
            return;
        }

        const bookings = DataManager.getBookings();
        const clientBookings = bookings.filter(b => 
            b.clientId === clientId && 
            b.status === 'completed' && 
            !b.invoiced
        );

        if (clientBookings.length === 0) {
            clientTripsTable.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No completed trips available</td></tr>';
            clientTripsSection.style.display = 'block';
            return;
        }

        clientTripsTable.innerHTML = clientBookings.map(booking => `
            <tr>
                <td>
                    <input type="checkbox" class="trip-checkbox" value="${booking.id}" onchange="BillingManager.calculateInvoiceTotal()">
                </td>
                <td><strong>${booking.id}</strong></td>
                <td>${formatDate(booking.pickupDate)}</td>
                <td>
                    ${booking.pickupLocation}<br>
                    <small class="text-muted">to ${booking.dropLocation}</small>
                </td>
                <td>${booking.vehicleType}</td>
                <td><strong>${formatCurrency(booking.amount)}</strong></td>
            </tr>
        `).join('');

        clientTripsSection.style.display = 'block';
    }

    static toggleAllTrips() {
        const selectAll = document.getElementById('selectAllTrips');
        const tripCheckboxes = document.querySelectorAll('.trip-checkbox');
        
        tripCheckboxes.forEach(checkbox => {
            checkbox.checked = selectAll.checked;
        });
        
        this.calculateInvoiceTotal();
    }

    static calculateInvoiceTotal() {
        const tripCheckboxes = document.querySelectorAll('.trip-checkbox:checked');
        const gstPercent = parseFloat(document.getElementById('gstPercent').value) || 0;
        
        let subtotal = 0;
        const bookings = DataManager.getBookings();
        
        tripCheckboxes.forEach(checkbox => {
            const booking = bookings.find(b => b.id === checkbox.value);
            if (booking) {
                subtotal += parseFloat(booking.amount) || 0;
            }
        });
        
        const gstAmount = (subtotal * gstPercent) / 100;
        const total = subtotal + gstAmount;
        
        document.getElementById('invoiceSubtotal').textContent = formatCurrency(subtotal);
        document.getElementById('invoiceGST').textContent = formatCurrency(gstAmount);
        document.getElementById('invoiceTotal').textContent = formatCurrency(total);
        
        // Enable/disable generate button
        const generateBtn = document.getElementById('generateInvoiceBtn');
        generateBtn.disabled = tripCheckboxes.length === 0;
    }

    static generateInvoice() {
        const clientId = document.getElementById('invoiceClientSelect').value;
        const gstPercent = parseFloat(document.getElementById('gstPercent').value) || 0;
        const notes = document.getElementById('invoiceNotes').value;
        const tripCheckboxes = document.querySelectorAll('.trip-checkbox:checked');
        
        if (!clientId || tripCheckboxes.length === 0) {
            showToast('Please select client and at least one trip', 'error');
            return;
        }
        
        const bookings = DataManager.getBookings();
        const clients = DataManager.getClients();
        const client = clients.find(c => c.id === clientId);
        
        const selectedTrips = Array.from(tripCheckboxes).map(checkbox => {
            return bookings.find(b => b.id === checkbox.value);
        }).filter(Boolean);
        
        // Calculate totals
        const subtotal = selectedTrips.reduce((sum, trip) => sum + (parseFloat(trip.amount) || 0), 0);
        const gstAmount = (subtotal * gstPercent) / 100;
        const total = subtotal + gstAmount;
        
        // Generate invoice
        const invoice = {
            id: generateId('INV'),
            invoiceNumber: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
            clientId: clientId,
            clientName: client ? (client.name || client.companyName) : 'Unknown',
            invoiceDate: new Date().toISOString(),
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
            trips: selectedTrips.map(trip => ({
                id: trip.id,
                date: trip.pickupDate,
                route: `${trip.pickupLocation} to ${trip.dropLocation}`,
                vehicleType: trip.vehicleType,
                amount: parseFloat(trip.amount) || 0
            })),
            subtotal: subtotal,
            gstPercent: gstPercent,
            gstAmount: gstAmount,
            totalAmount: subtotal,
            finalAmount: total,
            notes: notes,
            status: 'generated',
            createdAt: new Date().toISOString(),
            createdBy: 'admin'
        };
        
        // Save invoice
        const invoices = DataManager.getInvoices();
        invoices.push(invoice);
        localStorage.setItem('crm_invoices', JSON.stringify(invoices));
        
        // Mark trips as invoiced
        selectedTrips.forEach(trip => {
            const bookingIndex = bookings.findIndex(b => b.id === trip.id);
            if (bookingIndex !== -1) {
                bookings[bookingIndex].invoiced = true;
                bookings[bookingIndex].invoiceId = invoice.id;
            }
        });
        localStorage.setItem('crm_bookings', JSON.stringify(bookings));
        
        // Refresh data and UI
        this.loadInvoices();
        DataManager.updateDashboardStats();
        
        // Close modal and show success
        bootstrap.Modal.getInstance(document.getElementById('createInvoiceModal')).hide();
        showToast(`Invoice ${invoice.invoiceNumber} generated successfully!`, 'success');
        
        // Auto-open invoice view
        setTimeout(() => {
            this.viewInvoice(invoice.id);
        }, 1000);
    }

    static viewInvoice(invoiceId) {
        const invoice = this.currentInvoices.find(inv => inv.id === invoiceId);
        if (!invoice) {
            showToast('Invoice not found', 'error');
            return;
        }

        const settings = DataManager.getSettings();
        const clients = DataManager.getClients();
        const client = clients.find(c => c.id === invoice.clientId);

        const modalHtml = `
            <div class="modal fade" id="viewInvoiceModal" tabindex="-1">
                <div class="modal-dialog modal-xl">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title"><i class="fas fa-file-invoice me-2"></i>Tax Invoice: ${invoice.invoiceNumber}</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body" id="invoicePrintArea">
                            <div class="invoice-content" style="font-family: Arial, sans-serif; font-size: 12px; line-height: 1.4;">
                                <!-- Company Header -->
                                <div class="text-center mb-4 border-bottom pb-3">
                                    <h3 class="mb-1" style="color: #1e3a8a; font-weight: bold; font-size: 18px;">${settings.companyName}</h3>
                                    <p class="mb-1">${settings.address}</p>
                                    <p class="mb-1">Email: ${settings.email} | Phone: ${settings.phone} | Website: ${settings.website}</p>
                                    <p class="mb-0"><strong>GSTIN: ${settings.gstNumber} | PAN: ${settings.panNumber}</strong></p>
                                    ${settings.cin ? `<p class="mb-0">CIN: ${settings.cin}</p>` : ''}
                                </div>

                                <!-- Invoice Header -->
                                <div class="row mb-3">
                                    <div class="col-md-6">
                                        <h5 style="background: #f8f9fa; padding: 8px; border-left: 4px solid #dc2626; margin: 0;">TAX INVOICE</h5>
                                    </div>
                                    <div class="col-md-6 text-end">
                                        <table class="table table-sm table-borderless" style="width: auto; margin-left: auto;">
                                            <tr><td><strong>Invoice No:</strong></td><td>${invoice.invoiceNumber}</td></tr>
                                            <tr><td><strong>Invoice Date:</strong></td><td>${formatDate(invoice.invoiceDate)}</td></tr>
                                            <tr><td><strong>Due Date:</strong></td><td>${formatDate(invoice.dueDate)}</td></tr>
                                            <tr><td><strong>Place of Supply:</strong></td><td>Karnataka (${settings.stateCode})</td></tr>
                                        </table>
                                    </div>
                                </div>

                                <!-- Bill To Section -->
                                <div class="row mb-4">
                                    <div class="col-md-6">
                                        <div class="border p-3" style="min-height: 140px;">
                                            <h6 class="text-primary mb-2">Bill To:</h6>
                                            <p class="mb-1"><strong>${client ? (client.name || client.companyName) : 'Unknown Client'}</strong></p>
                                            ${client ? `
                                                ${client.contactPerson ? `<p class="mb-1">Contact: ${client.contactPerson}</p>` : ''}
                                                <p class="mb-1">${client.address || ''}</p>
                                                <p class="mb-1">${client.city ? client.city + ', ' : ''}${client.state || ''} ${client.pinCode || ''}</p>
                                                <p class="mb-1">Phone: ${client.phone}</p>
                                                <p class="mb-0">Email: ${client.email}</p>
                                                ${client.gstNumber ? `<p class="mb-0"><strong>GSTIN: ${client.gstNumber}</strong></p>` : ''}
                                            ` : ''}
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <div class="border p-3" style="min-height: 140px;">
                                            <h6 class="text-primary mb-2">Ship To:</h6>
                                            <p class="mb-1"><strong>${client ? (client.name || client.companyName) : 'Same as Bill To'}</strong></p>
                                            ${client ? `
                                                <p class="mb-1">${client.address || ''}</p>
                                                <p class="mb-0">${client.city ? client.city + ', ' : ''}${client.state || ''} ${client.pinCode || ''}</p>
                                            ` : '<p class="mb-0">Same as Bill To Address</p>'}
                                        </div>
                                    </div>
                                </div>

                                <!-- Trip Details Table -->
                                <div class="table-responsive mb-4">
                                    <table class="table table-bordered table-sm">
                                        <thead class="table-light">
                                            <tr style="font-size: 11px;">
                                                <th style="width: 5%;">#</th>
                                                <th style="width: 15%;">Trip ID</th>
                                                <th style="width: 12%;">Date</th>
                                                <th style="width: 30%;">Description of Services</th>
                                                <th style="width: 10%;">Vehicle Type</th>
                                                <th style="width: 8%;">HSN/SAC</th>
                                                <th style="width: 10%;">Rate (₹)</th>
                                                <th style="width: 10%;">Amount (₹)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${invoice.trips.map((trip, index) => `
                                                <tr style="font-size: 11px;">
                                                    <td>${index + 1}</td>
                                                    <td><strong>${trip.id}</strong></td>
                                                    <td>${formatDate(trip.date)}</td>
                                                    <td>Car Rental Service - ${trip.route}</td>
                                                    <td>${trip.vehicleType}</td>
                                                    <td>996511</td>
                                                    <td class="text-end">${formatCurrency(trip.amount)}</td>
                                                    <td class="text-end"><strong>${formatCurrency(trip.amount)}</strong></td>
                                                </tr>
                                            `).join('')}
                                            <tr><td colspan="8" style="height: 2px; border: none;"></td></tr>
                                        </tbody>
                                    </table>
                                </div>

                                <!-- Totals Section -->
                                <div class="row">
                                    <div class="col-md-8">
                                        ${invoice.notes ? `
                                            <div class="mb-3">
                                                <h6>Notes:</h6>
                                                <p style="font-size: 11px;">${invoice.notes}</p>
                                            </div>
                                        ` : ''}
                                        
                                        <div class="mb-3">
                                            <h6>Terms & Conditions:</h6>
                                            <ol style="font-size: 10px; margin-bottom: 0;">
                                                ${settings.terms.map(term => `<li>${term}</li>`).join('')}
                                            </ol>
                                        </div>
                                        
                                        <div style="font-size: 10px;">
                                            <p style="margin-bottom: 2px;"><strong>Bank Details:</strong></p>
                                            <p style="margin-bottom: 1px;">Bank: ${settings.bankName}</p>
                                            <p style="margin-bottom: 1px;">Branch: ${settings.branchName}</p>
                                            <p style="margin-bottom: 1px;">A/c No: ${settings.accountNumber}</p>
                                            <p style="margin-bottom: 1px;">IFSC: ${settings.ifscCode}</p>
                                            <p style="margin-bottom: 0;">SWIFT: ${settings.swiftCode}</p>
                                        </div>
                                    </div>
                                    <div class="col-md-4">
                                        <table class="table table-sm table-bordered">
                                            <tr>
                                                <td><strong>Subtotal:</strong></td>
                                                <td class="text-end"><strong>${formatCurrency(invoice.subtotal)}</strong></td>
                                            </tr>
                                            ${invoice.gstPercent > 0 ? `
                                                <tr>
                                                    <td>CGST (${invoice.gstPercent/2}%):</td>
                                                    <td class="text-end">${formatCurrency(invoice.gstAmount/2)}</td>
                                                </tr>
                                                <tr>
                                                    <td>SGST (${invoice.gstPercent/2}%):</td>
                                                    <td class="text-end">${formatCurrency(invoice.gstAmount/2)}</td>
                                                </tr>
                                            ` : ''}
                                            <tr>
                                                <td>Total Tax:</td>
                                                <td class="text-end"><strong>${formatCurrency(invoice.gstAmount)}</strong></td>
                                            </tr>
                                            <tr style="background: #f8f9fa;">
                                                <td><strong>Grand Total:</strong></td>
                                                <td class="text-end"><strong style="font-size: 14px;">${formatCurrency(invoice.finalAmount)}</strong></td>
                                            </tr>
                                            <tr>
                                                <td colspan="2" style="font-size: 10px; text-align: center;">
                                                    <strong>Amount in Words:</strong><br>
                                                    ${this.numberToWords(invoice.finalAmount)} Rupees Only
                                                </td>
                                            </tr>
                                        </table>
                                    </div>
                                </div>

                                <!-- Footer -->
                                <div class="row mt-4 pt-3 border-top">
                                    <div class="col-md-6">
                                        <p style="font-size: 10px; margin-bottom: 0;">
                                            <strong>Prepared By:</strong> Admin<br>
                                            <strong>Date:</strong> ${formatDate(invoice.createdAt)}
                                        </p>
                                    </div>
                                    <div class="col-md-6 text-end">
                                        <div style="margin-top: 40px;">
                                            <p style="font-size: 10px; margin-bottom: 0; border-top: 1px solid #ccc; padding-top: 5px; display: inline-block; min-width: 200px;">
                                                <strong>Authorised Signatory</strong><br>
                                                ${settings.companyShortName}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <!-- Computer Generated -->
                                <div class="text-center mt-3">
                                    <p style="font-size: 9px; color: #666; margin: 0;">
                                        This is a computer generated invoice and does not require physical signature.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-success" onclick="BillingManager.emailInvoice('${invoiceId}')">
                                <i class="fas fa-envelope me-1"></i>Email
                            </button>
                            <button type="button" class="btn btn-primary" onclick="BillingManager.printInvoice('${invoiceId}')">
                                <i class="fas fa-print me-1"></i>Print
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const existingModal = document.getElementById('viewInvoiceModal');
        if (existingModal) existingModal.remove();

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('viewInvoiceModal'));
        modal.show();

        document.getElementById('viewInvoiceModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    static numberToWords(amount) {
        // Simple number to words conversion for Indian currency
        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        
        const integerAmount = Math.floor(amount);
        if (integerAmount === 0) return 'Zero';
        
        let words = '';
        
        if (integerAmount >= 10000000) { // Crores
            const crores = Math.floor(integerAmount / 10000000);
            words += this.convertToWords(crores, ones, tens, teens) + ' Crore ';
            integerAmount %= 10000000;
        }
        
        if (integerAmount >= 100000) { // Lakhs
            const lakhs = Math.floor(integerAmount / 100000);
            words += this.convertToWords(lakhs, ones, tens, teens) + ' Lakh ';
            integerAmount %= 100000;
        }
        
        if (integerAmount >= 1000) { // Thousands
            const thousands = Math.floor(integerAmount / 1000);
            words += this.convertToWords(thousands, ones, tens, teens) + ' Thousand ';
            integerAmount %= 1000;
        }
        
        if (integerAmount >= 100) { // Hundreds
            const hundreds = Math.floor(integerAmount / 100);
            words += ones[hundreds] + ' Hundred ';
            integerAmount %= 100;
        }
        
        if (integerAmount > 0) {
            words += this.convertToWords(integerAmount, ones, tens, teens);
        }
        
        return words.trim();
    }
    
    static convertToWords(num, ones, tens, teens) {
        if (num === 0) return '';
        if (num < 10) return ones[num];
        if (num < 20) return teens[num - 10];
        return tens[Math.floor(num / 10)] + (num % 10 > 0 ? ' ' + ones[num % 10] : '');
    }

    static emailInvoice(invoiceId) {
        showToast('Email functionality will be implemented with SendGrid integration', 'info');
    }

    static editInvoice(invoiceId) {
        showToast('Invoice editing functionality coming soon', 'info');
    }

    static printInvoice(invoiceId) {
        const printArea = document.getElementById('invoicePrintArea');
        if (printArea) {
            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                    <head>
                        <title>Invoice ${document.querySelector('#viewInvoiceModal .modal-title').textContent}</title>
                        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                        <style>
                            @media print {
                                body { margin: 0; padding: 20px; font-size: 12px; }
                                .modal-header, .modal-footer { display: none !important; }
                            }
                        </style>
                    </head>
                    <body>
                        ${printArea.innerHTML}
                    </body>
                </html>
            `);
            printWindow.document.close();
            setTimeout(() => {
                printWindow.print();
                printWindow.close();
            }, 250);
        } else {
            window.print();
        }
    }
}