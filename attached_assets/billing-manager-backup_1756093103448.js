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
                                class: 'outline-success',
                                icon: 'download',
                                onclick: `BillingManager.downloadInvoice('${invoice.id}')`,
                                title: 'Download PDF'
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
        const clients = DataManager.getClients();
        
        if (clients.length === 0) {
            showToast('Please add clients first before creating invoices.', 'warning');
            return;
        }

        const modalBody = `
            <form id="create-invoice-form">
                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Select Client *</label>
                            <select class="form-select" name="clientId" required onchange="BillingManager.loadClientTrips()">
                                <option value="">Select Client</option>
                                ${clients.map(client => `
                                    <option value="${client.id}">
                                        ${client.name || client.companyName} - ${client.phone}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Invoice Date *</label>
                            <input type="date" class="form-control" name="invoiceDate" value="${new Date().toISOString().split('T')[0]}" required>
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label class="form-label">Select Completed Trips</label>
                    <div id="trips-selection" class="border rounded p-3" style="max-height: 300px; overflow-y: auto;">
                        <p class="text-muted">Please select a client first</p>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">GST Percentage (%)</label>
                            <input type="number" class="form-control" name="gstPercent" value="18" min="0" max="28" step="0.1" onchange="BillingManager.calculateInvoiceTotal()">
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Payment Terms</label>
                            <select class="form-select" name="paymentTerms">
                                <option value="immediate">Immediate</option>
                                <option value="net15">Net 15 Days</option>
                                <option value="net30" selected>Net 30 Days</option>
                                <option value="net45">Net 45 Days</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label class="form-label">Notes/Terms</label>
                    <textarea class="form-control" name="notes" rows="3" placeholder="Additional notes or terms for this invoice..."></textarea>
                </div>

                <!-- Invoice Summary -->
                <div id="invoice-summary" class="bg-light p-3 rounded" style="display: none;">
                    <h6><i class="fas fa-calculator"></i> Invoice Summary</h6>
                    <div class="row">
                        <div class="col-md-6">
                            <div class="d-flex justify-content-between">
                                <span>Subtotal:</span>
                                <span id="summary-subtotal">₹0.00</span>
                            </div>
                            <div class="d-flex justify-content-between">
                                <span>GST:</span>
                                <span id="summary-gst">₹0.00</span>
                            </div>
                            <hr>
                            <div class="d-flex justify-content-between fw-bold">
                                <span>Total Amount:</span>
                                <span id="summary-total">₹0.00</span>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-success" onclick="BillingManager.createInvoice()">Generate Invoice</button>
        `;

        // This function is already implemented above with Bootstrap modal
        console.log('Invoice modal should already be shown');
    }

    static loadClientTrips() {
        const clientId = document.querySelector('[name="clientId"]').value;
        const tripsContainer = document.getElementById('trips-selection');
        
        if (!clientId) {
            tripsContainer.innerHTML = '<p class="text-muted">Please select a client first</p>';
            return;
        }

        const completedBookings = DataManager.getBookings().filter(
            booking => booking.clientId === clientId && booking.status === 'completed'
        );

        if (completedBookings.length === 0) {
            tripsContainer.innerHTML = '<p class="text-muted">No completed trips found for this client</p>';
            return;
        }

        const drivers = DataManager.getDrivers();
        
        tripsContainer.innerHTML = `
            <div class="mb-2">
                <button type="button" class="btn btn-sm btn-outline-primary" onclick="BillingManager.selectAllTrips()">
                    Select All
                </button>
                <button type="button" class="btn btn-sm btn-outline-secondary" onclick="BillingManager.clearTripSelection()">
                    Clear All
                </button>
            </div>
            ${completedBookings.map(booking => {
                const driver = drivers.find(d => d.id === booking.driverId);
                return `
                    <div class="form-check mb-2 p-2 border rounded">
                        <input class="form-check-input trip-checkbox" type="checkbox" value="${booking.id}" id="trip-${booking.id}" onchange="BillingManager.calculateInvoiceTotal()">
                        <label class="form-check-label w-100" for="trip-${booking.id}">
                            <div class="d-flex justify-content-between">
                                <div>
                                    <strong>${booking.id}</strong> - ${formatDate(booking.pickupDateTime)}
                                    <br><small class="text-muted">
                                        ${booking.pickupLocation} → ${booking.dropLocation}
                                        ${driver ? ` | Driver: ${driver.name}` : ''}
                                    </small>
                                </div>
                                <div class="text-end">
                                    <strong>${formatCurrency(booking.amount)}</strong>
                                    <br><small class="text-muted">${booking.vehicleType}</small>
                                </div>
                            </div>
                        </label>
                    </div>
                `;
            }).join('')}
        `;
    }

    static selectAllTrips() {
        const checkboxes = document.querySelectorAll('.trip-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = true;
        });
        this.calculateInvoiceTotal();
    }

    static clearTripSelection() {
        const checkboxes = document.querySelectorAll('.trip-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        this.calculateInvoiceTotal();
    }

    static calculateInvoiceTotal() {
        const selectedTripIds = Array.from(document.querySelectorAll('.trip-checkbox:checked')).map(cb => cb.value);
        const gstPercent = parseFloat(document.querySelector('[name="gstPercent"]').value) || 0;
        
        if (selectedTripIds.length === 0) {
            document.getElementById('invoice-summary').style.display = 'none';
            return;
        }

        const bookings = DataManager.getBookings();
        const selectedBookings = bookings.filter(booking => selectedTripIds.includes(booking.id));
        
        const subtotal = selectedBookings.reduce((sum, booking) => sum + (booking.amount || 0), 0);
        const gstAmount = (subtotal * gstPercent) / 100;
        const totalAmount = subtotal + gstAmount;

        document.getElementById('summary-subtotal').textContent = formatCurrency(subtotal);
        document.getElementById('summary-gst').textContent = formatCurrency(gstAmount);
        document.getElementById('summary-total').textContent = formatCurrency(totalAmount);
        document.getElementById('invoice-summary').style.display = 'block';
    }

    static createInvoice() {
        const form = document.getElementById('create-invoice-form');
        const formData = new FormData(form);
        
        const selectedTripIds = Array.from(document.querySelectorAll('.trip-checkbox:checked')).map(cb => cb.value);
        
        if (selectedTripIds.length === 0) {
            showToast('Please select at least one trip for the invoice.', 'error');
            return;
        }

        const invoiceData = {
            clientId: formData.get('clientId'),
            invoiceDate: formData.get('invoiceDate'),
            trips: selectedTripIds,
            gstPercent: parseFloat(formData.get('gstPercent')) || 0,
            paymentTerms: formData.get('paymentTerms'),
            notes: formData.get('notes'),
            status: 'pending'
        };

        // Calculate amounts
        const bookings = DataManager.getBookings();
        const selectedBookings = bookings.filter(booking => selectedTripIds.includes(booking.id));
        
        invoiceData.totalAmount = selectedBookings.reduce((sum, booking) => sum + (booking.amount || 0), 0);
        invoiceData.gstAmount = (invoiceData.totalAmount * invoiceData.gstPercent) / 100;
        invoiceData.finalAmount = invoiceData.totalAmount + invoiceData.gstAmount;
        invoiceData.invoiceNumber = this.generateInvoiceNumber();

        if (DataManager.addInvoice(invoiceData)) {
            showToast('Invoice created successfully!', 'success');
            bootstrap.Modal.getInstance(document.querySelector('.modal.show')).hide();
            this.loadInvoices();
        } else {
            showToast('Error creating invoice. Please try again.', 'error');
        }
    }

    static generateInvoiceNumber() {
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');
        const invoiceCount = this.currentInvoices.length + 1;
        return `TAT/${year}/${month}/${String(invoiceCount).padStart(4, '0')}`;
    }

    static viewInvoice(invoiceId) {
        const invoice = DataManager.getInvoiceById(invoiceId);
        if (!invoice) {
            showToast('Invoice not found', 'error');
            return;
        }

        const client = DataManager.getClientById(invoice.clientId);
        const bookings = DataManager.getBookings().filter(booking => invoice.trips.includes(booking.id));
        const drivers = DataManager.getDrivers();
        const settings = DataManager.getSettings();

        const modalBody = this.generateInvoiceHTML(invoice, client, bookings, drivers, settings);

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            <button type="button" class="btn btn-info" onclick="BillingManager.printInvoice('${invoiceId}')">
                <i class="fas fa-print"></i> Print
            </button>
            <button type="button" class="btn btn-success" onclick="BillingManager.downloadInvoice('${invoiceId}')">
                <i class="fas fa-download"></i> Download PDF
            </button>
        `;

        showModal('Invoice Details', modalBody, modalFooter, 'xl');
    }

    static generateInvoiceHTML(invoice, client, bookings, drivers, settings) {
        return `
            <div id="invoice-content" class="invoice-container">
                <!-- Invoice Header -->
                <div class="invoice-header mb-4">
                    <div class="row">
                        <div class="col-md-6">
                            <h3 class="text-primary">${settings.companyName}</h3>
                            <p class="mb-1">${settings.address || 'Address not configured'}</p>
                            <p class="mb-1">Phone: ${settings.phone}</p>
                            <p class="mb-1">Email: ${settings.email}</p>
                            <p class="mb-1">Website: ${settings.website}</p>
                            ${settings.gstNumber ? `<p class="mb-0"><strong>GST No:</strong> ${settings.gstNumber}</p>` : ''}
                        </div>
                        <div class="col-md-6 text-end">
                            <h2 class="text-uppercase">INVOICE</h2>
                            <p class="mb-1"><strong>Invoice No:</strong> ${invoice.invoiceNumber}</p>
                            <p class="mb-1"><strong>Invoice Date:</strong> ${formatDate(invoice.invoiceDate)}</p>
                            <p class="mb-1"><strong>Payment Terms:</strong> ${invoice.paymentTerms}</p>
                        </div>
                    </div>
                </div>

                <!-- Bill To -->
                <div class="bill-to mb-4">
                    <div class="row">
                        <div class="col-md-6">
                            <h5>Bill To:</h5>
                            <p class="mb-1"><strong>${client ? (client.name || client.companyName) : 'Unknown Client'}</strong></p>
                            ${client && client.contactPerson ? `<p class="mb-1">Contact: ${client.contactPerson}</p>` : ''}
                            <p class="mb-1">${client ? client.address || 'Address not provided' : ''}</p>
                            <p class="mb-1">Phone: ${client ? client.phone : ''}</p>
                            <p class="mb-1">Email: ${client ? client.email : ''}</p>
                            ${client && client.gstNumber ? `<p class="mb-0"><strong>GST No:</strong> ${client.gstNumber}</p>` : ''}
                        </div>
                    </div>
                </div>

                <!-- Trip Details Table -->
                <div class="table-responsive mb-4">
                    <table class="table table-bordered">
                        <thead class="table-dark">
                            <tr>
                                <th>Sl.No</th>
                                <th>Date</th>
                                <th>Guest Name</th>
                                <th>Cab No</th>
                                <th>Cab Type</th>
                                <th>Total Usage</th>
                                <th>Basic Slab Rate</th>
                                <th colspan="3">Extra Hours</th>
                                <th colspan="3">Extra Kms</th>
                                <th>Driver Bata</th>
                                <th>Permit</th>
                                <th>Parking</th>
                                <th>Toll</th>
                                <th>Total Amount</th>
                            </tr>
                            <tr class="table-secondary">
                                <th></th>
                                <th></th>
                                <th></th>
                                <th></th>
                                <th></th>
                                <th>KMS/HRS</th>
                                <th></th>
                                <th>Hrs</th>
                                <th>Rate</th>
                                <th>Amt</th>
                                <th>Kms</th>
                                <th>Rate</th>
                                <th>Amt</th>
                                <th></th>
                                <th></th>
                                <th></th>
                                <th></th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            ${bookings.map((booking, index) => {
                                const driver = drivers.find(d => d.id === booking.driverId);
                                return `
                                    <tr>
                                        <td>${index + 1}</td>
                                        <td>${formatDate(booking.pickupDateTime)}</td>
                                        <td>${client ? (client.name || client.companyName) : 'N/A'}</td>
                                        <td>${driver ? driver.vehicleNumber || 'N/A' : 'N/A'}</td>
                                        <td>${booking.vehicleType}</td>
                                        <td>${booking.distance || 0} KMS / ${booking.duration || 0} HRS</td>
                                        <td>${formatCurrency(booking.baseAmount || booking.amount * 0.7)}</td>
                                        <td>${booking.extraHours || 0}</td>
                                        <td>${formatCurrency(booking.extraHourRate || 0)}</td>
                                        <td>${formatCurrency(booking.extraHoursAmount || 0)}</td>
                                        <td>${booking.extraKms || 0}</td>
                                        <td>${formatCurrency(booking.extraKmRate || 0)}</td>
                                        <td>${formatCurrency(booking.extraKmsAmount || 0)}</td>
                                        <td>${formatCurrency(booking.driverBata || 0)}</td>
                                        <td>${formatCurrency(booking.permit || 0)}</td>
                                        <td>${formatCurrency(booking.parking || 0)}</td>
                                        <td>${formatCurrency(booking.toll || 0)}</td>
                                        <td><strong>${formatCurrency(booking.amount)}</strong></td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                        <tfoot class="table-dark">
                            <tr>
                                <th colspan="17" class="text-end">Subtotal:</th>
                                <th>${formatCurrency(invoice.totalAmount)}</th>
                            </tr>
                            <tr>
                                <th colspan="17" class="text-end">GST (${invoice.gstPercent}%):</th>
                                <th>${formatCurrency(invoice.gstAmount)}</th>
                            </tr>
                            <tr>
                                <th colspan="17" class="text-end">Total Amount:</th>
                                <th><strong>${formatCurrency(invoice.finalAmount)}</strong></th>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <!-- Amount in Words -->
                <div class="amount-words mb-4">
                    <p><strong>Amount in Words:</strong> ${this.numberToWords(invoice.finalAmount)} Rupees Only</p>
                </div>

                <!-- Terms and Conditions -->
                <div class="terms mb-4">
                    <h6>Terms & Conditions:</h6>
                    <div class="small">
                        ${invoice.notes ? `<p>${invoice.notes}</p>` : ''}
                        <p>• Payment is due within ${invoice.paymentTerms === 'immediate' ? '0' : invoice.paymentTerms.replace('net', '')} days of invoice date.</p>
                        <p>• All disputes must be reported within 7 days of service completion.</p>
                        <p>• GST will be charged as per government regulations.</p>
                    </div>
                </div>

                <!-- Signature -->
                <div class="signature text-end">
                    <div style="margin-top: 60px;">
                        <div class="border-top d-inline-block px-4">
                            <p class="mb-0">Authorized Signature</p>
                            <p class="small">${settings.companyName}</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    static printInvoice(invoiceId) {
        const invoice = DataManager.getInvoiceById(invoiceId);
        if (!invoice) {
            showToast('Invoice not found', 'error');
            return;
        }

        const client = DataManager.getClientById(invoice.clientId);
        const bookings = DataManager.getBookings().filter(booking => invoice.trips.includes(booking.id));
        const drivers = DataManager.getDrivers();
        const settings = DataManager.getSettings();

        const invoiceHTML = this.generateInvoiceHTML(invoice, client, bookings, drivers, settings);
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice ${invoice.invoiceNumber}</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                <style>
                    body { font-family: Arial, sans-serif; }
                    .invoice-container { max-width: 210mm; margin: 0 auto; padding: 20px; }
                    @media print {
                        body { margin: 0; }
                        .invoice-container { padding: 10px; }
                    }
                    .table th, .table td { padding: 8px 4px; font-size: 12px; }
                </style>
            </head>
            <body>
                ${invoiceHTML}
                <script>
                    window.onload = function() {
                        window.print();
                        window.onafterprint = function() {
                            window.close();
                        }
                    }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }

    static downloadInvoice(invoiceId) {
        showToast('PDF download feature will be implemented with a PDF library', 'info');
        // This would typically use a PDF generation library like jsPDF
    }

    static numberToWords(amount) {
        // Simple number to words conversion for Indian currency
        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
        const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        
        function convertHundreds(num) {
            let result = '';
            if (num > 99) {
                result += ones[Math.floor(num / 100)] + ' Hundred ';
                num %= 100;
            }
            if (num > 19) {
                result += tens[Math.floor(num / 10)] + ' ';
                num %= 10;
            } else if (num > 9) {
                result += teens[num - 10] + ' ';
                return result;
            }
            if (num > 0) {
                result += ones[num] + ' ';
            }
            return result;
        }
        
        amount = Math.floor(amount);
        if (amount === 0) return 'Zero';
        
        let result = '';
        let crore = Math.floor(amount / 10000000);
        if (crore > 0) {
            result += convertHundreds(crore) + 'Crore ';
            amount %= 10000000;
        }
        
        let lakh = Math.floor(amount / 100000);
        if (lakh > 0) {
            result += convertHundreds(lakh) + 'Lakh ';
            amount %= 100000;
        }
        
        let thousand = Math.floor(amount / 1000);
        if (thousand > 0) {
            result += convertHundreds(thousand) + 'Thousand ';
            amount %= 1000;
        }
        
        if (amount > 0) {
            result += convertHundreds(amount);
        }
        
        return result.trim();
    }

    static editInvoice(invoiceId) {
        showToast('Edit invoice functionality will be implemented', 'info');
        // Implementation for editing invoices
    }
}

// Add billing data methods to DataManager
if (typeof DataManager !== 'undefined') {
    // Extend DataManager with invoice methods
    DataManager.STORAGE_KEYS.INVOICES = 'crm_invoices';

    // Initialize invoices storage
    const originalInit = DataManager.initializeData;
    DataManager.initializeData = function() {
        originalInit.call(this);
        if (!localStorage.getItem(this.STORAGE_KEYS.INVOICES)) {
            localStorage.setItem(this.STORAGE_KEYS.INVOICES, JSON.stringify([]));
        }
    };

    // Invoice operations
    DataManager.getInvoices = function() {
        return this.getData(this.STORAGE_KEYS.INVOICES);
    };

    DataManager.getInvoiceById = function(id) {
        const invoices = this.getInvoices();
        return invoices.find(invoice => invoice.id === id);
    };

    DataManager.addInvoice = function(invoice) {
        const invoices = this.getInvoices();
        invoice.id = invoice.id || generateId();
        invoice.createdAt = new Date().toISOString();
        invoices.push(invoice);
        return this.setData(this.STORAGE_KEYS.INVOICES, invoices);
    };

    DataManager.updateInvoice = function(id, updatedInvoice) {
        const invoices = this.getInvoices();
        const index = invoices.findIndex(invoice => invoice.id === id);
        if (index !== -1) {
            invoices[index] = { ...invoices[index], ...updatedInvoice };
            invoices[index].updatedAt = new Date().toISOString();
            return this.setData(this.STORAGE_KEYS.INVOICES, invoices);
        }
        return false;
    };

    DataManager.deleteInvoice = function(id) {
        const invoices = this.getInvoices();
        const filteredInvoices = invoices.filter(invoice => invoice.id !== id);
        return this.setData(this.STORAGE_KEYS.INVOICES, filteredInvoices);
    };

    // Update export/import to include invoices
    const originalExport = DataManager.exportAllData;
    DataManager.exportAllData = function() {
        const data = originalExport.call(this);
        data.invoices = this.getInvoices();
        return data;
    };

    const originalImport = DataManager.importAllData;
    DataManager.importAllData = function(data) {
        const result = originalImport.call(this, data);
        if (data.invoices) {
            this.setData(this.STORAGE_KEYS.INVOICES, data.invoices);
        }
        return result;
    };
}

// Add email invoice functionality to BillingManager
BillingManager.emailInvoice = function(invoiceId) {
        const invoice = this.currentInvoices.find(inv => inv.id === invoiceId);
        if (!invoice) {
            showToast('Invoice not found', 'error');
            return;
        }

        this.showEmailInvoiceModal(invoice);
};

BillingManager.showEmailInvoiceModal = function(invoice) {
        const clients = DataManager.getClients();
        const client = clients.find(c => c.id === invoice.clientId);
        const settings = JSON.parse(localStorage.getItem('app_settings') || '{}');
        
        const modalBody = `
            <div class="alert alert-info">
                <h6><i class="fas fa-envelope"></i> Email Invoice</h6>
                <p class="mb-0">Send invoice ${invoice.invoiceNumber} to client</p>
            </div>
            
            <form id="email-invoice-form">
                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">From Email *</label>
                            <input type="email" class="form-control" name="fromEmail" value="${settings.fromEmail || 'bookings@tatservices.in'}" required>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">To Email *</label>
                            <input type="email" class="form-control" name="toEmail" value="${client?.email || ''}" required>
                        </div>
                    </div>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">Subject *</label>
                    <input type="text" class="form-control" name="subject" value="Invoice ${invoice.invoiceNumber} - TatGO Services" required>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">Email Message</label>
                    <textarea class="form-control" name="emailMessage" rows="8">${this.generateEmailTemplate(invoice, client, settings)}</textarea>
                </div>
                
                <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="attachInvoice" checked>
                    <label class="form-check-label" for="attachInvoice">
                        Attach Invoice PDF (simulated)
                    </label>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="BillingManager.sendInvoiceEmail('${invoice.id}')">
                <i class="fas fa-paper-plane"></i> Send Email
            </button>
        `;

        const modal = createModal('emailInvoiceModal', 'Email Invoice', modalBody, modalFooter, 'modal-lg');
        new bootstrap.Modal(modal).show();
};

BillingManager.generateEmailTemplate = function(invoice, client, settings) {
        const template = settings.invoiceTemplate || `Dear {{clientName}},

Please find attached the invoice for your recent booking:

Invoice Number: {{invoiceNumber}}
Booking ID: {{bookingId}}
Service Date: {{serviceDate}}
Total Amount: ₹{{totalAmount}}
GST: ₹{{gstAmount}}
Final Amount: ₹{{finalAmount}}

Payment due within 30 days.

Thank you for choosing TatGO!

Best Regards,
Accounts Team
TAT IFM Services`;

        return template
            .replace(/{{clientName}}/g, client ? (client.name || client.companyName) : 'Valued Customer')
            .replace(/{{invoiceNumber}}/g, invoice.invoiceNumber)
            .replace(/{{bookingId}}/g, invoice.trips.map(t => t.bookingId).join(', '))
            .replace(/{{serviceDate}}/g, formatDate(invoice.serviceDate))
            .replace(/{{totalAmount}}/g, formatCurrency(invoice.totalAmount))
            .replace(/{{gstAmount}}/g, formatCurrency(invoice.gstAmount))
            .replace(/{{finalAmount}}/g, formatCurrency(invoice.finalAmount));
};

BillingManager.sendInvoiceEmail = function(invoiceId) {
        const form = document.getElementById('email-invoice-form');
        const formData = new FormData(form);
        
        const emailData = {
            from: formData.get('fromEmail'),
            to: formData.get('toEmail'),
            subject: formData.get('subject'),
            message: formData.get('emailMessage'),
            attachInvoice: formData.has('attachInvoice'),
            invoiceId: invoiceId,
            sentAt: new Date().toISOString()
        };

        // Store email log
        const emailLogs = JSON.parse(localStorage.getItem('email_logs') || '[]');
        emailLogs.push(emailData);
        localStorage.setItem('email_logs', JSON.stringify(emailLogs));

        // Close modal and show success
        bootstrap.Modal.getInstance(document.getElementById('emailInvoiceModal')).hide();
        showToast('Invoice email sent successfully!', 'success');
        
        // Note: In production, integrate with actual email service
        console.log('Email would be sent:', emailData);
};