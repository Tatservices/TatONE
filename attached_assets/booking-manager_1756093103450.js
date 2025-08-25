// Booking Manager for Car Rental Management System

class BookingManager {
    static currentBookings = [];
    static filteredBookings = [];

    static init() {
        this.loadBookings();
        this.setupEventListeners();
    }

    static loadBookings() {
        this.currentBookings = DataManager.getBookings();
        this.filteredBookings = [...this.currentBookings];
        this.renderBookingsTable();
        this.updateBookingStats();
    }

    static setupEventListeners() {
        // Filter event listeners
        const statusFilter = document.getElementById('booking-status-filter');
        const clientFilter = document.getElementById('booking-client-filter');
        const searchInput = document.getElementById('booking-search');

        if (statusFilter) statusFilter.addEventListener('change', () => this.filterBookings());
        if (clientFilter) clientFilter.addEventListener('change', () => this.filterBookings());
        if (searchInput) searchInput.addEventListener('input', debounce(() => this.filterBookings(), 300));

        this.populateClientFilter();
    }

    static populateClientFilter() {
        const clientFilter = document.getElementById('booking-client-filter');
        if (!clientFilter) return;

        const clients = DataManager.getClients();
        clientFilter.innerHTML = '<option value="">All Clients</option>';
        
        clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = client.name || client.companyName;
            clientFilter.appendChild(option);
        });
    }

    static renderBookingsTable() {
        const tableBody = document.getElementById('bookings-table');
        if (!tableBody) return;

        if (this.filteredBookings.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">No bookings found</td></tr>';
            return;
        }

        const clients = DataManager.getClients();
        const drivers = DataManager.getDrivers();

        tableBody.innerHTML = this.filteredBookings.map(booking => {
            const client = clients.find(c => c.id === booking.clientId);
            const driver = drivers.find(d => d.id === booking.driverId);

            return `
                <tr>
                    <td>
                        <strong>${booking.id}</strong>
                        <br><small class="text-muted">${formatDate(booking.createdAt)}</small>
                        ${booking.category ? `<br><span class="badge bg-secondary">${this.getCategoryLabel(booking.category)}</span>` : ''}
                        ${booking.clientUpdated && !booking.adminReviewed ? '<br><span class="badge bg-warning text-dark"><i class="fas fa-bell"></i> Client Updated</span>' : ''}
                        ${booking.updateNotification ? `<br><small class="text-warning">${booking.updateNotification}</small>` : ''}
                        ${booking.tatStart && booking.driverId ? `<br><small class="text-info">TAT: ${this.calculateTAT(booking)}h</small>` : ''}
                    </td>
                    <td>
                        ${client ? (booking.customerName || client.name || client.companyName) : 'Unknown Client'}
                        <br><small class="text-muted">${booking.customerPhone || client?.phone || ''}</small>
                        ${booking.bookingType ? `<br><span class="badge bg-info">${this.getBookingTypeLabel(booking.bookingType)}</span>` : ''}
                    </td>
                    <td>
                        ${formatDate(booking.pickupDateTime)}
                        ${booking.returnDateTime ? `<br><small class="text-muted">Return: ${formatDate(booking.returnDateTime)}</small>` : ''}
                        ${booking.packageDuration ? `<br><span class="badge bg-warning text-dark">${booking.packageDuration}</span>` : ''}
                        ${booking.hourlyDuration ? `<br><span class="badge bg-warning text-dark">${booking.hourlyDuration}h</span>` : ''}
                    </td>
                    <td>
                        <div class="text-truncate" title="${booking.pickupAddress || booking.pickupLocation}">
                            <strong>${booking.pickupLocation}</strong>
                        </div>
                        ${booking.pickupAddress ? `
                            <small class="text-muted">${booking.pickupAddress.substring(0, 50)}${booking.pickupAddress.length > 50 ? '...' : ''}</small>
                        ` : ''}
                        ${booking.dropLocation ? `
                            <br><small class="text-muted">→ ${booking.dropLocation}</small>
                        ` : ''}
                    </td>
                    <td>${createStatusBadge(booking.status)}</td>
                    <td>
                        ${booking.status === 'assigned' || booking.status === 'in-progress' || booking.status === 'completed' ? `
                            <button class="btn btn-outline-info btn-sm me-1" onclick="BookingManager.copyCustomerMessage('${booking.id}')" title="Copy Customer Message">
                                <i class="fas fa-user"></i> Cust_MSG
                            </button>
                            <button class="btn btn-outline-warning btn-sm" onclick="BookingManager.copyDriverMessage('${booking.id}')" title="Copy Driver Message">
                                <i class="fas fa-car"></i> Drv_MSG
                            </button>
                        ` : '<span class="text-muted">Assign driver first</span>'}
                    </td>
                    <td>
                        ${driver ? `
                            <strong>${driver.name}</strong>
                            <br><small class="text-muted">${driver.phone}</small>
                        ` : '<span class="text-muted">Not assigned</span>'}
                    </td>
                    <td>
                        <strong>${formatCurrency(booking.amount)}</strong>
                        ${booking.vehicleType ? `<br><small class="text-muted">${booking.vehicleType}</small>` : ''}
                    </td>
                    <td>
                        ${createActionButtons([
                            {
                                class: 'outline-primary',
                                icon: 'eye',
                                onclick: `BookingManager.viewBooking('${booking.id}')`,
                                title: 'View Details'
                            },
                            {
                                class: 'outline-success',
                                icon: 'edit',
                                onclick: `BookingManager.editBooking('${booking.id}')`,
                                title: 'Edit Booking'
                            },
                            {
                                class: 'outline-info',
                                icon: 'user-check',
                                onclick: `BookingManager.assignDriver('${booking.id}')`,
                                title: 'Assign Driver'
                            },
                            ...(booking.status === 'assigned' || booking.status === 'in-progress' ? [{
                                class: 'outline-success',
                                icon: 'check-circle',
                                onclick: `BookingManager.sendClientConfirmation('${booking.id}')`,
                                title: 'Send Client Confirmation'
                            }] : []),
                            ...(booking.status === 'completed' ? [{
                                class: 'outline-warning',
                                icon: 'calculator',
                                onclick: `BookingManager.showTripCalculation('${booking.id}')`,
                                title: 'Trip Calculation'
                            }] : []),
                            ...(booking.status === 'completed' ? [{
                                class: 'outline-success',
                                icon: 'file-invoice',
                                onclick: `BookingManager.uploadInvoice('${booking.id}')`,
                                title: 'Upload Invoice'
                            }] : []),
                            {
                                class: 'outline-primary',
                                icon: 'envelope',
                                onclick: `BookingManager.sendBookingEmail('${booking.id}')`,
                                title: 'Email',
                                disabled: booking.status !== 'assigned' && booking.status !== 'in-progress' && booking.status !== 'completed'
                            },
                            ...(booking.clientUpdated && !booking.adminReviewed ? [{
                                class: 'outline-warning',
                                icon: 'check-circle',
                                onclick: `BookingManager.reviewClientUpdates('${booking.id}')`,
                                title: 'Review Client Updates'
                            }] : []),
                            {
                                class: 'outline-danger',
                                icon: 'trash',
                                onclick: `BookingManager.deleteBooking('${booking.id}')`,
                                title: 'Delete'
                            }
                        ])}
                    </td>
                </tr>
            `;
        }).join('');
    }

    static filterBookings() {
        const statusFilter = document.getElementById('booking-status-filter').value;
        const clientFilter = document.getElementById('booking-client-filter').value;
        const searchTerm = document.getElementById('booking-search').value.toLowerCase();

        this.filteredBookings = this.currentBookings.filter(booking => {
            // Status filter
            if (statusFilter && booking.status !== statusFilter) {
                return false;
            }

            // Client filter
            if (clientFilter && booking.clientId !== clientFilter) {
                return false;
            }

            // Search filter
            if (searchTerm) {
                const client = DataManager.getClientById(booking.clientId);
                const searchableText = [
                    booking.id,
                    booking.pickupLocation,
                    booking.dropLocation,
                    booking.vehicleType,
                    client ? (client.name || client.companyName) : ''
                ].join(' ').toLowerCase();

                if (!searchableText.includes(searchTerm)) {
                    return false;
                }
            }

            return true;
        });

        this.renderBookingsTable();
    }

    static getCategoryLabel(category) {
        const labels = {
            'rentals': 'Car Rentals',
            'airport': 'Airport Transfer',
            'adhoc': 'Adhoc Pickup'
        };
        return labels[category] || category;
    }

    static getBookingTypeLabel(type) {
        const labels = {
            'hourly': 'Hourly',
            'package': 'Package',
            'custom': 'Custom'
        };
        return labels[type] || type;
    }

    static clearBookingFilters() {
        document.getElementById('booking-status-filter').value = '';
        document.getElementById('booking-client-filter').value = '';
        document.getElementById('booking-search').value = '';
        this.filterBookings();
    }

    static updateBookingStats() {
        const stats = DataManager.getDashboardStats();
        
        // Update dashboard cards
        const totalBookingsEl = document.getElementById('total-bookings');
        const openBookingsEl = document.getElementById('open-bookings');
        const activeBookingsEl = document.getElementById('active-bookings');
        const completedBookingsEl = document.getElementById('completed-bookings');

        if (totalBookingsEl) totalBookingsEl.textContent = stats.totalBookings;
        if (openBookingsEl) openBookingsEl.textContent = stats.openBookings;
        if (activeBookingsEl) activeBookingsEl.textContent = stats.inProgressBookings;
        if (completedBookingsEl) completedBookingsEl.textContent = stats.completedBookings;

        // Update recent bookings table
        this.updateRecentBookingsTable();
    }

    static updateRecentBookingsTable() {
        const tableBody = document.getElementById('recent-bookings-table');
        if (!tableBody) return;

        const recentBookings = this.currentBookings
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);

        if (recentBookings.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No recent bookings found</td></tr>';
            return;
        }

        const clients = DataManager.getClients();
        const drivers = DataManager.getDrivers();

        tableBody.innerHTML = recentBookings.map(booking => {
            const client = clients.find(c => c.id === booking.clientId);
            const driver = drivers.find(d => d.id === booking.driverId);

            return `
                <tr>
                    <td><strong>${booking.id}</strong></td>
                    <td>${client ? (client.name || client.companyName) : 'Unknown'}</td>
                    <td>${formatDate(booking.pickupDateTime)}</td>
                    <td>${createStatusBadge(booking.status)}</td>
                    <td>${driver ? driver.name : 'Not assigned'}</td>
                    <td>
                        <button class="btn btn-outline-primary btn-sm" onclick="BookingManager.viewBooking('${booking.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    static showAddBookingModal() {
        const clients = DataManager.getClients();
        const rates = DataManager.getRates();

        if (clients.length === 0) {
            showToast('Please add clients first before creating bookings.', 'warning');
            return;
        }

        const modalBody = `
            <form id="add-booking-form">
                <!-- Booking ID Display -->
                <div class="row mb-3">
                    <div class="col-md-12">
                        <div class="alert alert-info">
                            <strong>Booking ID: </strong><span id="booking-id-display">Will be generated after client selection</span>
                        </div>
                    </div>
                </div>

                <!-- Client Selection -->
                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Client Type *</label>
                            <select class="form-select" name="clientType" required onchange="BookingManager.onClientTypeChange()">
                                <option value="">Select Client Type</option>
                                <option value="corporate">Corporate (B2B)</option>
                                <option value="individual">Individual (B2C)</option>
                            </select>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Client *</label>
                            <select class="form-select" name="clientId" required onchange="BookingManager.onClientChange()" disabled>
                                <option value="">Select Client Type First</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Customer Details -->
                <div class="row">
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label class="form-label">Customer Name *</label>
                            <input type="text" class="form-control" name="customerName" required placeholder="Enter customer name">
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label class="form-label">Customer Phone *</label>
                            <input type="tel" class="form-control" name="customerPhone" required placeholder="Enter phone number">
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label class="form-label">AC Option *</label>
                            <select class="form-select" name="acOption" required>
                                <option value="">Select AC Option</option>
                                <option value="AC">AC</option>
                                <option value="Non AC">Non AC</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Customer Address -->
                <div class="row">
                    <div class="col-md-12">
                        <div class="mb-3">
                            <label class="form-label">Customer Address *</label>
                            <textarea class="form-control" name="customerAddress" rows="2" required placeholder="Enter complete address"></textarea>
                        </div>
                    </div>
                </div>

                <!-- Booking Type and Vehicle -->
                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Booking Type *</label>
                            <select class="form-select" name="bookingType" required>
                                <option value="">Select Booking Type</option>
                                <option value="Hourly 4Hrs / 40 Kms">Hourly 4Hrs / 40 Kms</option>
                                <option value="Hourly 8Hrs / 80 Kms">Hourly 8Hrs / 80 Kms</option>
                                <option value="Airport Transfer">Airport Transfer</option>
                                <option value="Outstation Trip">Outstation Trip</option>
                                <option value="Package">Package</option>
                                <option value="Only Pickup">Only Pickup</option>
                                <option value="Only Drop">Only Drop</option>
                                <option value="Pickup & Drop">Pickup & Drop</option>
                            </select>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Vehicle Type *</label>
                            <select class="form-select" name="vehicleType" required>
                                ${window.VehicleTypes ? VehicleTypes.getOptionsHTML() : `
                                    <option value="">Select Vehicle Type</option>
                                    <option value="Hatchback">Hatchback</option>
                                    <option value="Sedan">Sedan</option>
                                    <option value="SUV">SUV</option>
                                    <option value="Crysta">Crysta</option>
                                    <option value="Premium">Premium</option>
                                    <option value="Luxury">Luxury</option>
                                    <option value="Tempo Traveller">Tempo Traveller</option>
                                    <option value="Mini Bus">Mini Bus</option>
                                    <option value="Bus">Bus</option>
                                    <option value="4 Seater">4 Seater</option>
                                    <option value="6 Seater">6 Seater</option>
                                    <option value="7 Seater">7 Seater</option>
                                    <option value="8 Seater">8 Seater</option>
                                    <option value="10 Seater">10 Seater</option>
                                    <option value="12 Seater">12 Seater</option>
                                    <option value="15 Seater">15 Seater</option>
                                    <option value="17 Seater">17 Seater</option>
                                    <option value="20 Seater">20 Seater</option>
                                    <option value="24 Seater">24 Seater</option>
                                    <option value="28 Seater">28 Seater</option>
                                    <option value="32 Seater">32 Seater</option>
                                    <option value="35 Seater">35 Seater</option>
                                    <option value="42 Seater">42 Seater</option>
                                    <option value="45 Seater">45 Seater</option>
                                    <option value="47 Seater">47 Seater</option>
                                    <option value="49 Seater">49 Seater</option>
                                    <option value="52 Seater">52 Seater</option>
                                `}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Pickup Date & Time *</label>
                            <input type="datetime-local" class="form-control" name="pickupDateTime" required>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Return Date & Time</label>
                            <input type="datetime-local" class="form-control" name="returnDateTime">
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Pickup Location *</label>
                            <textarea class="form-control" name="pickupLocation" rows="2" required></textarea>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Drop Location *</label>
                            <textarea class="form-control" name="dropLocation" rows="2" required></textarea>
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label class="form-label">Additional Request or Instructions</label>
                    <textarea class="form-control" name="specialInstructions" rows="3" placeholder="Enter any special requests or instructions"></textarea>
                </div>

                <div class="mb-3">
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" name="isNightTravel" id="isNightTravel" onchange="BookingManager.calculateAmount()">
                        <label class="form-check-label" for="isNightTravel">
                            Night Travel (10 PM - 6 AM)
                        </label>
                    </div>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-success" onclick="BookingManager.saveBooking()">Create Booking</button>
        `;

        const modal = createModal('addBookingModal', 'Create New Booking', modalBody, modalFooter);
        new bootstrap.Modal(modal).show();

        // Set default pickup time to current time + 1 hour
        const pickupInput = modal.querySelector('[name="pickupDateTime"]');
        const defaultTime = new Date();
        defaultTime.setHours(defaultTime.getHours() + 1);
        pickupInput.value = formatDateForInput(defaultTime);
    }

    static generateBookingId(clientName = '') {
        const now = new Date();
        const year = now.getFullYear().toString().slice(-2);
        const month = (now.getMonth() + 1).toString().padStart(2, '0').slice(-2);
        const date = now.getDate().toString().padStart(2, '0').slice(-2);
        
        // Get first 3 letters of client name (for B2B) or use 'CUS' for individual
        let clientCode = 'CUS';
        if (clientName && clientName.length >= 3) {
            clientCode = clientName.substring(0, 3).toUpperCase();
        }
        
        // Get existing bookings to determine next sequential number
        const bookings = DataManager.getBookings();
        const today = now.toISOString().split('T')[0];
        const todayBookings = bookings.filter(b => b.pickupDate === today);
        const nextNum = (todayBookings.length + 1).toString().padStart(4, '0');
        
        return `TRB${year}${month}${date}${clientCode}${nextNum}`;
    }

    static onClientTypeChange() {
        const form = document.getElementById('add-booking-form') || document.getElementById('edit-booking-form');
        const clientTypeSelect = form.querySelector('[name="clientType"]');
        const clientSelect = form.querySelector('[name="clientId"]');
        
        if (!clientTypeSelect.value) {
            clientSelect.disabled = true;
            clientSelect.innerHTML = '<option value="">Select Client Type First</option>';
            return;
        }

        clientSelect.disabled = false;
        clientSelect.innerHTML = '<option value="">Loading clients...</option>';

        const clients = DataManager.getClients();
        const filteredClients = clients.filter(client => 
            clientTypeSelect.value === 'corporate' ? client.type === 'corporate' : client.type === 'individual'
        );

        clientSelect.innerHTML = '<option value="">Select Client</option>';
        filteredClients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = client.name || client.companyName;
            clientSelect.appendChild(option);
        });
    }

    static onClientChange() {
        const form = document.getElementById('add-booking-form') || document.getElementById('edit-booking-form');
        const clientSelect = form.querySelector('[name="clientId"]');
        const bookingIdDisplay = document.getElementById('booking-id-display');
        
        if (clientSelect.value && bookingIdDisplay) {
            const clients = DataManager.getClients();
            const selectedClient = clients.find(c => c.id === clientSelect.value);
            if (selectedClient) {
                const clientName = selectedClient.name || selectedClient.companyName;
                const bookingId = this.generateBookingId(clientName);
                bookingIdDisplay.textContent = bookingId;
            }
        }
    }

    static copyCustomerMessage(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = booking.driverId ? DataManager.getDriverById(booking.driverId) : null;
        
        if (!booking || !client || !driver) {
            showToast('Missing booking, client, or driver information', 'error');
            return;
        }

        const message = `Greeting from TAT Services
Please note your Booking details
Dear ${booking.customerName || 'Customer'}

Booking Id: ${booking.id}
Booking Type: ${booking.bookingType || 'N/A'}
Date & Time: ${formatDate(booking.pickupDateTime)}
Cab Type: ${booking.vehicleType} (${booking.acOption || 'AC'})
Pickup Address: ${booking.customerAddress || 'N/A'}
Pickup Location: ${booking.pickupLocation}
Drop Location: ${booking.dropLocation || 'N/A'}
Vehicle Reg No: ${driver.vehicleNumber || 'N/A'}
Driver Name: ${driver.name}
Mob No: ${driver.phone}

Please feel free to reach us on 9620909040 for further assistance or issues`;

        navigator.clipboard.writeText(message).then(() => {
            showToast('Customer message copied to clipboard!', 'success');
        }).catch(() => {
            showToast('Failed to copy message', 'error');
        });
    }

    static copyDriverMessage(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        
        if (!booking || !client) {
            showToast('Missing booking or client information', 'error');
            return;
        }

        const message = `Greeting from TAT Services
Please note your Trip Booking details

Company Name: ${client.companyName || client.name}
Customer Name: ${booking.customerName || 'N/A'}
Customer Phone: ${booking.customerPhone || 'N/A'}
Booking Id: ${booking.id}
Booking Type: ${booking.bookingType || 'N/A'}
Date & Time: ${formatDate(booking.pickupDateTime)}
Pickup Location: ${booking.pickupLocation}
Drop Location: ${booking.dropLocation || 'N/A'}

Call for any support or information on 9620909040`;

        navigator.clipboard.writeText(message).then(() => {
            showToast('Driver message copied to clipboard!', 'success');
        }).catch(() => {
            showToast('Failed to copy message', 'error');
        });
    }

    static calculateAmount() {
        const form = document.getElementById('add-booking-form');
        if (!form) return;

        const clientId = form.clientId.value;
        const vehicleType = form.vehicleType.value;
        const distance = parseFloat(form.estimatedDistance.value) || 0;
        const duration = parseFloat(form.estimatedDuration.value) || 0;
        const isNightTravel = form.isNightTravel.checked;

        if (!clientId || !vehicleType) return;

        const client = DataManager.getClientById(clientId);
        if (!client) return;

        const rate = DataManager.getRateByVehicleAndClient(vehicleType, client.type);
        if (!rate) return;

        const amount = calculateBookingAmount(rate.id, distance, duration, isNightTravel);
        form.amount.value = amount;
    }

    static saveBooking() {
        const form = document.getElementById('add-booking-form');
        if (!validateForm(form)) {
            showToast('Please fill in all required fields.', 'error');
            return;
        }

        const formData = new FormData(form);
        // Generate booking ID
        const clientId = formData.get('clientId');
        const client = DataManager.getClientById(clientId);
        const clientName = client ? (client.name || client.companyName) : '';
        const bookingId = this.generateBookingId(clientName);

        const booking = {
            id: bookingId,
            clientId: formData.get('clientId'),
            customerName: formData.get('customerName'),
            customerPhone: formData.get('customerPhone'),
            customerAddress: formData.get('customerAddress'),
            bookingType: formData.get('bookingType'),
            acOption: formData.get('acOption'),
            vehicleType: formData.get('vehicleType'),
            pickupDateTime: formData.get('pickupDateTime'),
            returnDateTime: formData.get('returnDateTime') || null,
            pickupLocation: formData.get('pickupLocation'),
            dropLocation: formData.get('dropLocation'),
            specialInstructions: formData.get('specialInstructions') || '',
            isNightTravel: formData.has('isNightTravel'),
            status: 'open',
            driverId: null,
            vendorId: null,
            amount: 0 // Will be calculated based on rates
        };

        const validationErrors = DataManager.validateBooking(booking);
        if (validationErrors.length > 0) {
            showToast(validationErrors.join('<br>'), 'error');
            return;
        }

        if (DataManager.addBooking(booking)) {
            bootstrap.Modal.getInstance(document.getElementById('addBookingModal')).hide();
            this.loadBookings();
            showToast('Booking created successfully!', 'success');
        } else {
            showToast('Error creating booking. Please try again.', 'error');
        }
    }

    static viewBooking(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = booking.driverId ? DataManager.getDriverById(booking.driverId) : null;
        const vendor = booking.vendorId ? DataManager.getVendorById(booking.vendorId) : null;

        const modalBody = `
            <div class="row">
                <div class="col-md-6">
                    <h6>Booking Details</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Booking ID:</strong></td><td>${booking.id}</td></tr>
                        <tr><td><strong>Status:</strong></td><td>${createStatusBadge(booking.status)}</td></tr>
                        ${booking.category ? `<tr><td><strong>Service Type:</strong></td><td><span class="badge bg-secondary">${this.getCategoryLabel(booking.category)}</span></td></tr>` : ''}
                        ${booking.bookingType ? `<tr><td><strong>Booking Type:</strong></td><td><span class="badge bg-info">${this.getBookingTypeLabel(booking.bookingType)}</span></td></tr>` : ''}
                        ${booking.packageDuration ? `<tr><td><strong>Package Duration:</strong></td><td><span class="badge bg-warning text-dark">${booking.packageDuration}</span></td></tr>` : ''}
                        ${booking.hourlyDuration ? `<tr><td><strong>Duration:</strong></td><td><span class="badge bg-warning text-dark">${booking.hourlyDuration} hours</span></td></tr>` : ''}
                        <tr><td><strong>Vehicle Type:</strong></td><td>${booking.vehicleType}</td></tr>
                        <tr><td><strong>AC Option:</strong></td><td>${booking.acOption || 'AC'}</td></tr>
                        <tr><td><strong>Amount:</strong></td><td>${formatCurrency(booking.amount)}</td></tr>
                        <tr><td><strong>Created:</strong></td><td>${formatDate(booking.createdAt)}</td></tr>
                    </table>
                </div>
                <div class="col-md-6">
                    <h6>Customer Details</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Customer Name:</strong></td><td>${booking.customerName || client?.name || client?.companyName || 'Unknown'}</td></tr>
                        <tr><td><strong>Contact Phone:</strong></td><td>${booking.customerPhone || client?.phone || 'N/A'}</td></tr>
                        <tr><td><strong>Client Type:</strong></td><td>${client ? client.type : 'Unknown'}</td></tr>
                        <tr><td><strong>Email:</strong></td><td>${client ? client.email : 'N/A'}</td></tr>
                        ${client?.companyName ? `<tr><td><strong>Company:</strong></td><td>${client.companyName}</td></tr>` : ''}
                    </table>
                </div>
            </div>

            <div class="row mt-3">
                <div class="col-md-6">
                    <h6>Trip Details</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Pickup Date:</strong></td><td>${formatDate(booking.pickupDateTime)}</td></tr>
                        ${booking.returnDateTime ? `<tr><td><strong>Return Date:</strong></td><td>${formatDate(booking.returnDateTime)}</td></tr>` : ''}
                        <tr><td><strong>Pickup Location:</strong></td><td>${booking.pickupLocation}</td></tr>
                        ${booking.pickupAddress ? `<tr><td><strong>Pickup Address:</strong></td><td>${booking.pickupAddress}</td></tr>` : ''}
                        ${booking.dropLocation ? `<tr><td><strong>Drop Location:</strong></td><td>${booking.dropLocation}</td></tr>` : ''}
                    </table>
                </div>
                <div class="col-md-6">
                    <h6>Assignment Details</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Vendor:</strong></td><td>${vendor ? vendor.name : 'Not assigned'}</td></tr>
                        <tr><td><strong>Driver:</strong></td><td>${driver ? driver.name : 'Not assigned'}</td></tr>
                        <tr><td><strong>Driver Phone:</strong></td><td>${driver ? formatPhoneDisplay(driver.phone) : 'N/A'}</td></tr>
                        <tr><td><strong>License:</strong></td><td>${driver ? driver.licenseNumber : 'N/A'}</td></tr>
                    </table>
                </div>
            </div>

            ${booking.specialInstructions || booking.driverInstructions ? `
                <div class="row mt-3">
                    <div class="col-12">
                        <h6>Instructions</h6>
                        <p class="bg-light p-2 rounded">${booking.specialInstructions || booking.driverInstructions}</p>
                    </div>
                </div>
            ` : ''}

            <div class="row mt-3">
                <div class="col-12">
                    <h6>Status History</h6>
                    <div class="status-timeline">
                        <div class="status-step ${booking.status === 'open' || booking.status === 'assigned' || booking.status === 'in-progress' || booking.status === 'completed' ? 'active' : ''}">
                            <div class="status-step-icon">
                                <i class="fas fa-clock"></i>
                            </div>
                            <div class="status-step-label">Open</div>
                        </div>
                        <div class="status-step ${booking.status === 'assigned' || booking.status === 'in-progress' || booking.status === 'completed' ? 'active' : ''}">
                            <div class="status-step-icon">
                                <i class="fas fa-user-check"></i>
                            </div>
                            <div class="status-step-label">Assigned</div>
                        </div>
                        <div class="status-step ${booking.status === 'in-progress' || booking.status === 'completed' ? 'active' : ''}">
                            <div class="status-step-icon">
                                <i class="fas fa-spinner"></i>
                            </div>
                            <div class="status-step-label">In Progress</div>
                        </div>
                        <div class="status-step ${booking.status === 'completed' ? 'active' : ''}">
                            <div class="status-step-icon">
                                <i class="fas fa-check-circle"></i>
                            </div>
                            <div class="status-step-label">Completed</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            <button type="button" class="btn btn-info" onclick="BookingManager.assignDriver('${bookingId}')">Assign Driver</button>
            <button type="button" class="btn btn-warning" onclick="BookingManager.updateStatus('${bookingId}')">Update Status</button>
            <button type="button" class="btn btn-outline-primary" onclick="BookingManager.sendBookingEmail('${bookingId}')" ${booking.status !== 'assigned' && booking.status !== 'in-progress' && booking.status !== 'completed' ? 'disabled' : ''}>
                <i class="fas fa-envelope"></i> Email
            </button>
        `;

        const modal = createModal('viewBookingModal', `Booking Details - ${booking.id}`, modalBody, modalFooter);
        new bootstrap.Modal(modal).show();
    }

    static editBooking(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const clients = DataManager.getClients();

        const modalBody = `
            <form id="edit-booking-form">
                <input type="hidden" name="bookingId" value="${booking.id}">
                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Client *</label>
                            <select class="form-select" name="clientId" required>
                                <option value="">Select Client</option>
                                ${clients.map(client => 
                                    `<option value="${client.id}" ${client.id === booking.clientId ? 'selected' : ''}>${client.name || client.companyName} (${client.type})</option>`
                                ).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Vehicle Type *</label>
                            <select class="form-select" name="vehicleType" required>
                                <option value="">Select Vehicle Type</option>
                                ${['sedan', 'suv', 'hatchback', 'luxury', 'tempo', 'bus'].map(type =>
                                    `<option value="${type}" ${type === booking.vehicleType ? 'selected' : ''}>${type.charAt(0).toUpperCase() + type.slice(1)}</option>`
                                ).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Pickup Date & Time *</label>
                            <input type="datetime-local" class="form-control" name="pickupDateTime" value="${formatDateForInput(booking.pickupDateTime)}" required>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Return Date & Time</label>
                            <input type="datetime-local" class="form-control" name="returnDateTime" value="${booking.returnDateTime ? formatDateForInput(booking.returnDateTime) : ''}">
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Pickup Location *</label>
                            <textarea class="form-control" name="pickupLocation" rows="2" required>${booking.pickupLocation}</textarea>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="mb-3">
                            <label class="form-label">Drop Location *</label>
                            <textarea class="form-control" name="dropLocation" rows="2" required>${booking.dropLocation}</textarea>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label class="form-label">Amount (₹) *</label>
                            <input type="number" class="form-control" name="amount" value="${booking.amount}" min="0" required>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="mb-3">
                            <label class="form-label">Status</label>
                            <select class="form-select" name="status">
                                ${['open', 'assigned', 'in-progress', 'completed'].map(status =>
                                    `<option value="${status}" ${status === booking.status ? 'selected' : ''}>${status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}</option>`
                                ).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label class="form-label">Special Instructions</label>
                    <textarea class="form-control" name="specialInstructions" rows="2">${booking.specialInstructions || ''}</textarea>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-success" onclick="BookingManager.updateBooking()">Update Booking</button>
        `;

        const modal = createModal('editBookingModal', 'Edit Booking', modalBody, modalFooter);
        new bootstrap.Modal(modal).show();
    }

    static updateBooking() {
        const form = document.getElementById('edit-booking-form');
        if (!validateForm(form)) {
            showToast('Please fill in all required fields.', 'error');
            return;
        }

        const formData = new FormData(form);
        const bookingId = formData.get('bookingId');
        
        const updatedBooking = {
            clientId: formData.get('clientId'),
            vehicleType: formData.get('vehicleType'),
            pickupDateTime: formData.get('pickupDateTime'),
            returnDateTime: formData.get('returnDateTime') || null,
            pickupLocation: formData.get('pickupLocation'),
            dropLocation: formData.get('dropLocation'),
            amount: parseFloat(formData.get('amount')),
            status: formData.get('status'),
            specialInstructions: formData.get('specialInstructions') || '',
            updatedAt: new Date().toISOString()
        };

        if (DataManager.updateBooking(bookingId, updatedBooking)) {
            bootstrap.Modal.getInstance(document.getElementById('editBookingModal')).hide();
            this.loadBookings();
            showToast('Booking updated successfully!', 'success');
        } else {
            showToast('Error updating booking. Please try again.', 'error');
        }
    }

    static assignDriver(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const vendors = DataManager.getVendors().filter(v => v.status === 'active');
        const availableDrivers = DataManager.getAvailableDrivers();

        if (availableDrivers.length === 0) {
            showToast('No available drivers found. Please add drivers first.', 'warning');
            return;
        }

        const modalBody = `
            <form id="assign-driver-form">
                <input type="hidden" name="bookingId" value="${bookingId}">
                
                <div class="mb-3">
                    <label class="form-label">Select Vendor *</label>
                    <select class="form-select" name="vendorId" required onchange="BookingManager.filterDriversByVendor()">
                        <option value="">Select Vendor</option>
                        ${vendors.map(vendor => 
                            `<option value="${vendor.id}">${vendor.name}</option>`
                        ).join('')}
                    </select>
                </div>

                <div class="mb-3">
                    <label class="form-label">Select Driver *</label>
                    <select class="form-select" name="driverId" required disabled>
                        <option value="">Select driver from vendor first</option>
                    </select>
                </div>

                <div id="driver-details" class="mt-3" style="display: none;">
                    <h6>Driver Details</h6>
                    <div class="bg-light p-3 rounded">
                        <div id="driver-info"></div>
                    </div>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-success" onclick="BookingManager.saveDriverAssignment()">Assign Driver</button>
        `;

        const modal = createModal('assignDriverModal', 'Assign Driver to Booking', modalBody, modalFooter);
        new bootstrap.Modal(modal).show();

        // Setup driver selection change handler
        setTimeout(() => {
            const driverSelect = document.querySelector('[name="driverId"]');
            if (driverSelect) {
                driverSelect.addEventListener('change', function() {
                    if (this.value) {
                        const driver = DataManager.getDriverById(this.value);
                        const vendor = DataManager.getVendorById(driver.vendorId);
                        document.getElementById('driver-info').innerHTML = `
                            <strong>Name:</strong> ${driver.name}<br>
                            <strong>License:</strong> ${driver.licenseNumber}<br>
                            <strong>Phone:</strong> ${formatPhoneDisplay(driver.phone)}<br>
                            <strong>Vehicle Type:</strong> ${driver.vehicleType}<br>
                            <strong>Vehicle Number:</strong> ${driver.vehicleNumber || 'N/A'}<br>
                            <strong>Vendor:</strong> ${vendor ? vendor.name : 'Unknown'}
                        `;
                        document.getElementById('driver-details').style.display = 'block';
                    } else {
                        document.getElementById('driver-details').style.display = 'none';
                    }
                });
            }
        }, 100);
    }

    static filterDriversByVendor() {
        const vendorSelect = document.querySelector('[name="vendorId"]');
        const driverSelect = document.querySelector('[name="driverId"]');
        
        if (!vendorSelect || !driverSelect) return;

        const vendorId = vendorSelect.value;
        
        if (vendorId) {
            const vendorDrivers = DataManager.getDriversByVendor(vendorId)
                .filter(driver => driver.status === 'available');
            
            driverSelect.innerHTML = '<option value="">Select Driver</option>';
            vendorDrivers.forEach(driver => {
                const option = document.createElement('option');
                option.value = driver.id;
                option.textContent = `${driver.name} (${driver.vehicleType})`;
                driverSelect.appendChild(option);
            });
            
            driverSelect.disabled = false;
        } else {
            driverSelect.innerHTML = '<option value="">Select vendor first</option>';
            driverSelect.disabled = true;
        }
    }

    static saveDriverAssignment() {
        const form = document.getElementById('assign-driver-form');
        if (!validateForm(form)) {
            showToast('Please select both vendor and driver.', 'error');
            return;
        }

        const formData = new FormData(form);
        const bookingId = formData.get('bookingId');
        const vendorId = formData.get('vendorId');
        const driverId = formData.get('driverId');

        const updatedBooking = {
            vendorId: vendorId,
            driverId: driverId,
            status: 'assigned',
            assignedAt: new Date().toISOString()
        };

        // Update driver status to busy
        DataManager.updateDriverStatus(driverId, 'busy');

        if (DataManager.updateBooking(bookingId, updatedBooking)) {
            // CRITICAL: Sync to both admin and client portal storage
            try {
                // Update admin storage (crm_bookings)
                const adminBookings = JSON.parse(localStorage.getItem('crm_bookings') || '[]');
                const adminIndex = adminBookings.findIndex(b => b.id === bookingId);
                if (adminIndex !== -1) {
                    adminBookings[adminIndex] = { ...adminBookings[adminIndex], ...updatedBooking };
                    localStorage.setItem('crm_bookings', JSON.stringify(adminBookings));
                }
                
                // Update client portal storage (tatgo_bookings)
                const clientBookings = JSON.parse(localStorage.getItem('tatgo_bookings') || '[]');
                const clientIndex = clientBookings.findIndex(b => b.id === bookingId);
                if (clientIndex !== -1) {
                    clientBookings[clientIndex] = { ...clientBookings[clientIndex], ...updatedBooking };
                    localStorage.setItem('tatgo_bookings', JSON.stringify(clientBookings));
                }
                
                console.log('Driver assignment synced to both admin and client storage');
            } catch (error) {
                console.error('Storage sync error:', error);
            }
            
            bootstrap.Modal.getInstance(document.getElementById('assignDriverModal')).hide();
            this.loadBookings();
            showToast('Driver assigned successfully! You can now send client confirmation.', 'success');
        } else {
            showToast('Error assigning driver. Please try again.', 'error');
        }
    }

    static sendClientConfirmation(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = booking.driverId ? DataManager.getDriverById(booking.driverId) : null;
        const vendor = booking.vendorId ? DataManager.getVendorById(booking.vendorId) : null;

        if (!driver) {
            showToast('Please assign a driver first before sending confirmation.', 'warning');
            return;
        }

        const confirmationContent = this.generateClientConfirmationContent(booking, client, driver, vendor);
        
        const modalBody = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle me-2"></i>
                Review the confirmation details below and choose how to send it to the client.
            </div>
            
            <div class="card">
                <div class="card-header bg-primary text-white">
                    <h6 class="mb-0"><i class="fas fa-envelope me-2"></i>Client Confirmation Message</h6>
                </div>
                <div class="card-body">
                    <pre class="bg-light p-3 rounded" style="white-space: pre-wrap; font-family: 'Segoe UI', sans-serif;">${confirmationContent}</pre>
                </div>
            </div>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-info" onclick="BookingManager.copyConfirmationMessage('${bookingId}')">
                <i class="fas fa-copy me-2"></i>Copy Message
            </button>
            <button type="button" class="btn btn-warning" onclick="BookingManager.sendConfirmationEmail('${bookingId}')">
                <i class="fas fa-envelope me-2"></i>Email Client
            </button>
            <button type="button" class="btn" style="background-color: #25D366; color: white;" onclick="BookingManager.sendWhatsAppConfirmation('${bookingId}')">
                <i class="fab fa-whatsapp me-2"></i>WhatsApp
            </button>
            <button type="button" class="btn btn-success" onclick="BookingManager.markConfirmationSent('${bookingId}')">
                <i class="fas fa-check me-2"></i>Mark as Sent
            </button>
        `;

        const modal = createModal('clientConfirmationModal', 'Send Client Confirmation', modalBody, modalFooter);
        new bootstrap.Modal(modal).show();
    }

    static generateClientConfirmationContent(booking, client, driver, vendor) {
        const customerName = booking.customerName || client.name || client.companyName;
        const notificationPrefs = client.notificationPreferences || { both: true };
        
        let greeting = `Dear ${customerName},`;
        
        // Check if notifications should be sent to admin only
        if (notificationPrefs.adminOnly) {
            greeting = `Dear Admin,\n\nBooking confirmation for ${customerName}:`;
        } else if (notificationPrefs.customerOnly) {
            greeting = `Dear ${customerName},`;
        } else {
            greeting = `Dear ${customerName},`;
        }
        
        return `${greeting}

Greetings from TAT IFM Services!

Your booking has been CONFIRMED and a driver has been assigned. Here are your booking details:

BOOKING CONFIRMATION
Booking ID: ${booking.id}
Service Type: ${this.getCategoryLabel(booking.category)}
${booking.bookingType ? `Booking Type: ${this.getBookingTypeLabel(booking.bookingType)}\n` : ''}${booking.packageDuration ? `Package Duration: ${booking.packageDuration}\n` : ''}${booking.hourlyDuration ? `Duration: ${booking.hourlyDuration} hours\n` : ''}

TRIP DETAILS
Pickup Date & Time: ${formatDate(booking.pickupDateTime)}
${booking.returnDateTime ? `Return Date & Time: ${formatDate(booking.returnDateTime)}\n` : ''}Pickup Location: ${booking.pickupLocation}
${booking.pickupAddress ? `Pickup Address: ${booking.pickupAddress}\n` : ''}${booking.dropLocation ? `Drop Location: ${booking.dropLocation}\n` : ''}
Vehicle Type: ${booking.vehicleType} (${booking.acOption || 'AC'})

DRIVER DETAILS
Driver Name: ${driver.name}
Contact Number: ${driver.phone}
License Number: ${driver.licenseNumber}
Vehicle Registration: ${driver.vehicleNumber || 'Will be updated'}
${vendor ? `Vendor: ${vendor.name}\n` : ''}
IMPORTANT INSTRUCTIONS:
1. Driver will contact you 30 minutes before pickup time
2. Please be ready at the pickup location on time
3. Carry a valid ID proof during travel
4. For any changes or support, contact us immediately
${booking.driverInstructions ? `\nSPECIAL NOTES:\n${booking.driverInstructions}` : ''}

SUPPORT CONTACT
24/7 Support: 9620909040
Email: tatifmservices@gmail.com
WhatsApp: https://wa.me/919620909040

For quick support, you can also reach us on WhatsApp at +91 9620909040

Thank you for choosing TAT IFM Services!
We appreciate your business and look forward to serving you.

Best regards,
TAT IFM Services Team
"Where Excellence Meets Reliability"

---
This is an automated confirmation from TatGO Booking System
Booking confirmed on: ${new Date().toLocaleString()}`;
    }

    static copyConfirmationMessage(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = DataManager.getDriverById(booking.driverId);
        const vendor = DataManager.getVendorById(booking.vendorId);
        
        const message = this.generateClientConfirmationContent(booking, client, driver, vendor);
        
        navigator.clipboard.writeText(message).then(() => {
            showToast('Confirmation message copied to clipboard!', 'success');
        }).catch(() => {
            showToast('Failed to copy message', 'error');
        });
    }

    static sendConfirmationEmail(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = DataManager.getDriverById(booking.driverId);
        const vendor = DataManager.getVendorById(booking.vendorId);
        
        const emailSubject = `TatGO Booking Confirmed - ${booking.id} - ${booking.customerName}`;
        const emailBody = this.generateClientConfirmationContent(booking, client, driver, vendor);
        const notificationPrefs = client.notificationPreferences || { both: true };
        
        // Determine recipients based on notification preferences
        let recipients = [];
        let ccRecipients = ['tatgobooking@gmail.com'];
        
        if (notificationPrefs.adminOnly) {
            recipients = ['tatgobooking@gmail.com'];
            ccRecipients = [];
        } else if (notificationPrefs.customerOnly) {
            recipients = [client.email || 'customer@email.com'];
        } else { // both
            recipients = [client.email || 'customer@email.com'];
        }
        
        const toEmails = recipients.join(',');
        const ccEmails = ccRecipients.join(',');
        
        const mailtoLink = `mailto:${toEmails}${ccEmails ? `?cc=${ccEmails}` : '?'}${ccEmails ? '&' : ''}subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
        
        // Open default email client
        window.location.href = mailtoLink;
        
        showToast('Email client opened with confirmation details. Please send the email to complete client notification.', 'info');
    }

    static sendWhatsAppConfirmation(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = DataManager.getDriverById(booking.driverId);
        const vendor = DataManager.getVendorById(booking.vendorId);
        
        const message = this.generateWhatsAppMessage(booking, client, driver, vendor);
        const notificationPrefs = client.notificationPreferences || { both: true };
        
        // Determine phone number based on notification preferences
        let phoneNumber = '919620909040'; // Default admin number
        
        if (notificationPrefs.customerOnly && client.phone) {
            phoneNumber = client.phone.replace(/\D/g, ''); // Remove non-digits
            if (!phoneNumber.startsWith('91')) {
                phoneNumber = '91' + phoneNumber;
            }
        }
        
        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
        
        showToast('WhatsApp opened with booking confirmation. Please send the message.', 'info');
    }

    static generateWhatsAppMessage(booking, client, driver, vendor) {
        const customerName = booking.customerName || client.name || client.companyName;
        
        return `🚗 *TatGO Booking Confirmed* 🚗

Dear ${customerName},

Your booking has been *CONFIRMED*! 

📋 *Booking Details:*
• Booking ID: ${booking.id}
• Service: ${this.getCategoryLabel(booking.category)}
• Date: ${formatDate(booking.pickupDateTime)}
• Pickup: ${booking.pickupLocation}
${booking.dropLocation ? `• Drop: ${booking.dropLocation}` : ''}

👨‍✈️ *Driver Details:*
• Name: ${driver.name}
• Phone: ${driver.phone}
• Vehicle: ${driver.vehicleModel} (${driver.vehicleNumber})

📞 *Support:*
Call/WhatsApp: +91 9620909040

*TAT IFM Services*
"Where Excellence Meets Reliability"`;
    }

    static markConfirmationSent(bookingId) {
        // Update booking status to in-progress and mark confirmation as sent
        const updatedBooking = {
            status: 'in-progress',
            confirmationSent: true,
            confirmationSentAt: new Date().toISOString()
        };

        if (DataManager.updateBooking(bookingId, updatedBooking)) {
            bootstrap.Modal.getInstance(document.getElementById('clientConfirmationModal')).hide();
            this.loadBookings();
            showToast('Booking marked as confirmed and in-progress! Client has been notified.', 'success');
        } else {
            showToast('Error updating booking status. Please try again.', 'error');
        }
    }

    static updateStatus(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        
        const modalBody = `
            <form id="update-status-form">
                <input type="hidden" name="bookingId" value="${bookingId}">
                
                <div class="mb-3">
                    <label class="form-label">Current Status</label>
                    <p class="form-control-plaintext">${createStatusBadge(booking.status)}</p>
                </div>

                <div class="mb-3">
                    <label class="form-label">New Status *</label>
                    <select class="form-select" name="status" required>
                        <option value="">Select New Status</option>
                        ${['open', 'assigned', 'in-progress', 'completed'].map(status =>
                            `<option value="${status}" ${status === booking.status ? 'disabled' : ''}>${status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}</option>`
                        ).join('')}
                    </select>
                </div>

                <div class="mb-3">
                    <label class="form-label">Status Update Notes</label>
                    <textarea class="form-control" name="statusNotes" rows="3" placeholder="Optional notes about this status update..."></textarea>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-success" onclick="BookingManager.saveStatusUpdate()">Update Status</button>
        `;

        const modal = createModal('updateStatusModal', 'Update Booking Status', modalBody, modalFooter);
        new bootstrap.Modal(modal).show();
    }

    static saveStatusUpdate() {
        const form = document.getElementById('update-status-form');
        if (!validateForm(form)) {
            showToast('Please select a new status.', 'error');
            return;
        }

        const formData = new FormData(form);
        const bookingId = formData.get('bookingId');
        const newStatus = formData.get('status');
        const statusNotes = formData.get('statusNotes');

        const booking = DataManager.getBookingById(bookingId);
        
        // If completing booking, make driver available again
        if (newStatus === 'completed' && booking.driverId) {
            DataManager.updateDriver(booking.driverId, { status: 'available' });
        }

        const updatedBooking = {
            status: newStatus,
            statusNotes: statusNotes,
            completedAt: newStatus === 'completed' ? new Date().toISOString() : booking.completedAt
        };

        if (DataManager.updateBooking(bookingId, updatedBooking)) {
            bootstrap.Modal.getInstance(document.getElementById('updateStatusModal')).hide();
            this.loadBookings();
            showToast('Booking status updated successfully!', 'success');
        } else {
            showToast('Error updating status. Please try again.', 'error');
        }
    }

    static showTripCalculation(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        const client = DataManager.getClientById(booking.clientId);
        const driver = DataManager.getDriverById(booking.driverId);

        // Get applicable rates for this booking - more flexible matching
        const rates = DataManager.getRates().filter(rate => {
            // Allow "All Clients" or specific client name match
            const clientMatch = !rate.clientName || 
                               rate.clientName === 'All Clients' || 
                               rate.clientName === (client?.name || client?.companyName);
            
            // Allow "All Vehicle Types" or specific vehicle type match
            const vehicleMatch = !rate.vehicleType || 
                                rate.vehicleType === 'All Vehicle Types' || 
                                rate.vehicleType === booking.vehicleType;
            
            // Match by client type (corporate/individual)
            const clientTypeMatch = rate.clientType === client?.type || 
                                   rate.clientType === 'individual';
            
            // Check if rate is active (default to true if not specified)
            const isActive = rate.isActive !== false;
            
            return clientMatch && vehicleMatch && clientTypeMatch && isActive;
        });

        const modalBody = `
            <form id="trip-calculation-form">
                <input type="hidden" name="bookingId" value="${bookingId}">
                
                <!-- Booking Information -->
                <div class="row mb-4">
                    <div class="col-12">
                        <div class="alert alert-info">
                            <h6><i class="fas fa-info-circle"></i> Booking Details</h6>
                            <div class="row">
                                <div class="col-md-6">
                                    <strong>Booking ID:</strong> ${booking.id}<br>
                                    <strong>Client:</strong> ${client ? (client.name || client.companyName) : 'Unknown'}<br>
                                    <strong>Vehicle:</strong> ${booking.vehicleType}<br>
                                    <strong>Driver:</strong> ${driver ? driver.name : 'Not assigned'}
                                </div>
                                <div class="col-md-6">
                                    <strong>Pickup:</strong> ${booking.pickupLocation}<br>
                                    <strong>Drop:</strong> ${booking.dropLocation || 'N/A'}<br>
                                    <strong>Date:</strong> ${formatDate(booking.pickupDateTime)}<br>
                                    <strong>Status:</strong> ${createStatusBadge(booking.status)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Rate Selection -->
                <div class="row mb-4">
                    <div class="col-12">
                        <div class="mb-3">
                            <label class="form-label"><strong>Select Rate for Calculation *</strong></label>
                            <select class="form-select" name="rateId" required onchange="BookingManager.updateTripCalculation()">
                                <option value="">Select applicable rate</option>
                                ${rates.map(rate => {
                                    const slabRates = rate.slabBaseRates || [{ slabBase: 'General Rate', slabBaseRate: rate.slabBaseRate || 1000 }];
                                    return slabRates.map(slab => `
                                        <option value="${rate.id}" data-slab-base="${slab.slabBase}" data-slab-rate="${slab.slabBaseRate}" 
                                                data-extra-kms="${rate.extraKms || 10}" data-extra-hours="${rate.extraHours || 100}"
                                                data-driver-day="${rate.driverAllowanceDay || 0}" data-driver-night="${rate.driverAllowanceNight || 0}"
                                                data-tax-permit="${rate.taxPermit || 0}" data-toll-fees="${rate.tollFees || 0}" data-tips="${rate.tips || 0}">
                                            ${slab.slabBase} - ₹${slab.slabBaseRate} (${rate.clientName || 'All Clients'})
                                        </option>
                                    `).join('');
                                }).join('')}
                            </select>
                            ${rates.length === 0 ? '<div class="form-text text-warning">No rates found for this client/vehicle combination. Please create rates first.</div>' : ''}
                        </div>
                    </div>
                </div>

                <!-- Manual Trip Entry -->
                <div class="card mb-4">
                    <div class="card-header">
                        <h6 class="mb-0"><i class="fas fa-edit"></i> Trip Details - Manual Entry</h6>
                    </div>
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-3">
                                <div class="mb-3">
                                    <label class="form-label">Total Kms *</label>
                                    <input type="number" class="form-control" name="totalKms" min="0" step="0.1" required onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="mb-3">
                                    <label class="form-label">Total Hours *</label>
                                    <input type="number" class="form-control" name="totalHours" min="0" step="0.25" required onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="mb-3">
                                    <label class="form-label">Parking Fees (₹)</label>
                                    <input type="number" class="form-control" name="parkingFees" min="0" value="0" onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="mb-3">
                                    <label class="form-label">Toll Fees (₹)</label>
                                    <input type="number" class="form-control" name="tollFeesActual" min="0" value="0" onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label class="form-label">Driver Allowance Day (₹)</label>
                                    <input type="number" class="form-control" name="driverAllowanceDayActual" min="0" value="0" onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label class="form-label">Driver Allowance Night (₹)</label>
                                    <input type="number" class="form-control" name="driverAllowanceNightActual" min="0" value="0" onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label class="form-label">Tips (₹)</label>
                                    <input type="number" class="form-control" name="tipsActual" min="0" value="0" onchange="BookingManager.updateTripCalculation()">
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Calculation Summary -->
                <div id="calculation-summary" class="card" style="display: none;">
                    <div class="card-header bg-primary text-white">
                        <h6 class="mb-0"><i class="fas fa-calculator"></i> Calculation Summary</h6>
                    </div>
                    <div class="card-body">
                        <div id="calculation-content"></div>
                    </div>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-success" onclick="BookingManager.saveTripCalculation()" id="save-calculation-btn" disabled>Save Calculation</button>
        `;

        const modal = createModal('tripCalculationModal', 'Trip Calculation & Billing', modalBody, modalFooter, 'modal-xl');
        new bootstrap.Modal(modal).show();
    }

    static updateTripCalculation() {
        const form = document.getElementById('trip-calculation-form');
        const rateSelect = form.querySelector('[name="rateId"]');
        const totalKms = parseFloat(form.querySelector('[name="totalKms"]').value) || 0;
        const totalHours = parseFloat(form.querySelector('[name="totalHours"]').value) || 0;
        
        const summaryDiv = document.getElementById('calculation-summary');
        const contentDiv = document.getElementById('calculation-content');
        const saveBtn = document.getElementById('save-calculation-btn');

        if (!rateSelect.value || totalKms === 0 || totalHours === 0) {
            summaryDiv.style.display = 'none';
            saveBtn.disabled = true;
            return;
        }

        const selectedOption = rateSelect.selectedOptions[0];
        const slabBase = selectedOption.dataset.slabBase;
        const slabRate = parseFloat(selectedOption.dataset.slabRate);
        const extraKmsRate = parseFloat(selectedOption.dataset.extraKms);
        const extraHoursRate = parseFloat(selectedOption.dataset.extraHours);

        // Get manual entries
        const parkingFees = parseFloat(form.querySelector('[name="parkingFees"]').value) || 0;
        const tollFeesActual = parseFloat(form.querySelector('[name="tollFeesActual"]').value) || 0;
        const driverAllowanceDayActual = parseFloat(form.querySelector('[name="driverAllowanceDayActual"]').value) || 0;
        const driverAllowanceNightActual = parseFloat(form.querySelector('[name="driverAllowanceNightActual"]').value) || 0;
        const tipsActual = parseFloat(form.querySelector('[name="tipsActual"]').value) || 0;

        let calculation = this.calculateTripAmount(slabBase, slabRate, totalKms, totalHours, extraKmsRate, extraHoursRate);
        
        // Add manual charges
        const totalManualCharges = parkingFees + tollFeesActual + driverAllowanceDayActual + driverAllowanceNightActual + tipsActual;
        const grandTotal = calculation.totalAmount + totalManualCharges;

        contentDiv.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6>Base Calculation</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Slab Base:</strong></td><td>${slabBase}</td></tr>
                        <tr><td><strong>Slab Rate:</strong></td><td>${formatCurrency(slabRate)}</td></tr>
                        <tr><td><strong>Total Kms:</strong></td><td>${totalKms} km</td></tr>
                        <tr><td><strong>Total Hours:</strong></td><td>${totalHours} hrs</td></tr>
                        ${calculation.extraKms > 0 ? `<tr><td><strong>Extra Kms:</strong></td><td>${calculation.extraKms} km @ ${formatCurrency(extraKmsRate)}</td></tr>` : ''}
                        ${calculation.extraHours > 0 ? `<tr><td><strong>Extra Hours:</strong></td><td>${calculation.extraHours} hrs @ ${formatCurrency(extraHoursRate)}</td></tr>` : ''}
                        <tr><td><strong>Base Amount:</strong></td><td><strong>${formatCurrency(calculation.totalAmount)}</strong></td></tr>
                    </table>
                </div>
                <div class="col-md-6">
                    <h6>Additional Charges</h6>
                    <table class="table table-sm">
                        ${parkingFees > 0 ? `<tr><td>Parking Fees:</td><td>${formatCurrency(parkingFees)}</td></tr>` : ''}
                        ${tollFeesActual > 0 ? `<tr><td>Toll Fees:</td><td>${formatCurrency(tollFeesActual)}</td></tr>` : ''}
                        ${driverAllowanceDayActual > 0 ? `<tr><td>Driver Allowance (Day):</td><td>${formatCurrency(driverAllowanceDayActual)}</td></tr>` : ''}
                        ${driverAllowanceNightActual > 0 ? `<tr><td>Driver Allowance (Night):</td><td>${formatCurrency(driverAllowanceNightActual)}</td></tr>` : ''}
                        ${tipsActual > 0 ? `<tr><td>Tips:</td><td>${formatCurrency(tipsActual)}</td></tr>` : ''}
                        <tr><td><strong>Additional Total:</strong></td><td><strong>${formatCurrency(totalManualCharges)}</strong></td></tr>
                    </table>
                </div>
            </div>
            <div class="row">
                <div class="col-12">
                    <div class="alert alert-success">
                        <h5><i class="fas fa-rupee-sign"></i> Grand Total: ${formatCurrency(grandTotal)}</h5>
                        <small>Base calculation + Additional charges</small>
                    </div>
                </div>
            </div>
        `;

        summaryDiv.style.display = 'block';
        saveBtn.disabled = false;
    }

    static calculateTripAmount(slabBase, slabRate, totalKms, totalHours, extraKmsRate, extraHoursRate) {
        // Validate and ensure numeric inputs
        const numericSlabRate = parseFloat(slabRate) || 0;
        const numericTotalKms = parseFloat(totalKms) || 0;
        const numericTotalHours = parseFloat(totalHours) || 0;
        const numericExtraKmsRate = parseFloat(extraKmsRate) || 0;
        const numericExtraHoursRate = parseFloat(extraHoursRate) || 0;
        
        if (numericSlabRate <= 0) {
            console.warn('Invalid slab rate for calculation:', slabRate);
            return {
                baseAmount: 0,
                extraKms: 0,
                extraHours: 0,
                extraKmsAmount: 0,
                extraHoursAmount: 0,
                totalAmount: 0,
                error: 'Invalid rate configuration'
            };
        }
        
        let baseAmount = numericSlabRate;
        let extraKms = 0;
        let extraHours = 0;
        let extraKmsAmount = 0;
        let extraHoursAmount = 0;
        let calculationNotes = [];

        switch (slabBase) {
            case 'Hourly 4Hrs / 40 Kms':
                // Check if trip exceeds 4hr/40km limits and needs upgrade to 8hr slab
                if (numericTotalHours > 6.25 || numericTotalKms > 60) {
                    // Auto-upgrade to 8 hours slab for better value
                    baseAmount = numericSlabRate * 1.6; // More realistic 8hr rate
                    calculationNotes.push('Auto-upgraded to 8Hr slab for better value');
                    
                    // Calculate extras based on 8hr/80km limits
                    extraHours = Math.max(0, numericTotalHours - 8);
                    extraKms = Math.max(0, numericTotalKms - 80);
                } else {
                    // Standard 4hr/40km calculation
                    extraHours = Math.max(0, numericTotalHours - 4);
                    extraKms = Math.max(0, numericTotalKms - 40);
                }
                break;
                
            case 'Hourly 8Hrs / 80 Kms':
                extraHours = Math.max(0, numericTotalHours - 8);
                extraKms = Math.max(0, numericTotalKms - 80);
                break;
                
            case 'Airport Transfer':
            case 'Package':
            case 'Only Pickup':
            case 'Only Drop':
            case 'Pickup & Drop':
            case 'Custom':
                // Fixed rates - no extra calculations needed
                calculationNotes.push('Fixed rate service - no extra charges calculated');
                break;
                
            case 'Outstation Trip':
                // Outstation typically has different base calculations
                // Usually calculated per day with km allowances
                const baseKmsPerDay = 300; // Standard 300km per day
                const baseHoursPerDay = 10; // Standard 10 hours per day
                
                extraKms = Math.max(0, numericTotalKms - baseKmsPerDay);
                extraHours = Math.max(0, numericTotalHours - baseHoursPerDay);
                calculationNotes.push(`Outstation: ${baseKmsPerDay}km/${baseHoursPerDay}hr base included`);
                break;
                
            default:
                calculationNotes.push('Unknown slab base - using basic calculation');
                break;
        }

        // Calculate extra amounts with proper rounding
        extraKmsAmount = Math.round((extraKms * numericExtraKmsRate) * 100) / 100;
        extraHoursAmount = Math.round((extraHours * numericExtraHoursRate) * 100) / 100;
        
        // Calculate final total with proper rounding
        const totalAmount = Math.round((baseAmount + extraKmsAmount + extraHoursAmount) * 100) / 100;

        const calculation = {
            baseAmount: Math.round(baseAmount * 100) / 100,
            extraKms: Math.round(extraKms * 100) / 100,
            extraHours: Math.round(extraHours * 100) / 100,
            extraKmsAmount,
            extraHoursAmount,
            totalAmount,
            calculationNotes,
            slabBase,
            inputValues: {
                totalKms: numericTotalKms,
                totalHours: numericTotalHours,
                slabRate: numericSlabRate,
                extraKmsRate: numericExtraKmsRate,
                extraHoursRate: numericExtraHoursRate
            }
        };
        
        console.log('Trip calculation details:', calculation);
        return calculation;
    }

    static saveTripCalculation() {
        const form = document.getElementById('trip-calculation-form');
        if (!validateForm(form)) {
            showToast('Please fill in all required fields.', 'error');
            return;
        }

        const formData = new FormData(form);
        const bookingId = formData.get('bookingId');
        
        // Collect all calculation data
        const tripCalculation = {
            rateId: formData.get('rateId'),
            totalKms: parseFloat(formData.get('totalKms')),
            totalHours: parseFloat(formData.get('totalHours')),
            parkingFees: parseFloat(formData.get('parkingFees')) || 0,
            tollFeesActual: parseFloat(formData.get('tollFeesActual')) || 0,
            driverAllowanceDayActual: parseFloat(formData.get('driverAllowanceDayActual')) || 0,
            driverAllowanceNightActual: parseFloat(formData.get('driverAllowanceNightActual')) || 0,
            tipsActual: parseFloat(formData.get('tipsActual')) || 0,
            calculatedAt: new Date().toISOString()
        };

        // Calculate final amount
        const rateSelect = form.querySelector('[name="rateId"]');
        const selectedOption = rateSelect.selectedOptions[0];
        const slabBase = selectedOption.dataset.slabBase;
        const slabRate = parseFloat(selectedOption.dataset.slabRate);
        const extraKmsRate = parseFloat(selectedOption.dataset.extraKms);
        const extraHoursRate = parseFloat(selectedOption.dataset.extraHours);

        const calculation = this.calculateTripAmount(slabBase, slabRate, tripCalculation.totalKms, tripCalculation.totalHours, extraKmsRate, extraHoursRate);
        const totalManualCharges = tripCalculation.parkingFees + tripCalculation.tollFeesActual + tripCalculation.driverAllowanceDayActual + tripCalculation.driverAllowanceNightActual + tripCalculation.tipsActual;
        const finalAmount = calculation.totalAmount + totalManualCharges;

        // Update booking with calculation
        const updatedBooking = {
            tripCalculation: tripCalculation,
            calculatedAmount: finalAmount,
            amount: finalAmount // Update the booking amount
        };

        if (DataManager.updateBooking(bookingId, updatedBooking)) {
            bootstrap.Modal.getInstance(document.getElementById('tripCalculationModal')).hide();
            this.loadBookings();
            showToast('Trip calculation saved successfully!', 'success');
        } else {
            showToast('Error saving calculation. Please try again.', 'error');
        }
    }

    static deleteBooking(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        
        showConfirmDialog(
            'Delete Booking',
            `Are you sure you want to delete booking ${booking.id}? This action cannot be undone.`,
            () => {
                // If booking has assigned driver, make them available
                if (booking.driverId) {
                    DataManager.updateDriver(booking.driverId, { status: 'available' });
                }
                
                if (DataManager.deleteBooking(bookingId)) {
                    this.loadBookings();
                    showToast('Booking deleted successfully!', 'success');
                } else {
                    showToast('Error deleting booking. Please try again.', 'error');
                }
            }
        );
    }

    static sendBookingEmail(bookingId) {
        const booking = DataManager.getBookingById(bookingId);
        if (!booking) {
            showToast('Booking not found', 'error');
            return;
        }

        // Check if booking is assigned
        if (booking.status !== 'assigned' && booking.status !== 'in-progress' && booking.status !== 'completed') {
            showToast('Email can only be sent after booking is assigned to a driver', 'warning');
            return;
        }

        const client = DataManager.getClientById(booking.clientId);
        const driver = booking.driverId ? DataManager.getDriverById(booking.driverId) : null;
        const vendor = booking.vendorId ? DataManager.getVendorById(booking.vendorId) : null;
        const settings = DataManager.getSettings();

        if (!client || !client.email) {
            showToast('Client email address not found. Please update client details first.', 'warning');
            return;
        }

        // Get email template
        const template = this.getBookingEmailTemplate(booking, client, driver, vendor, settings);
        
        this.showEmailPreviewModal(booking, client, template);
    }

    static getBookingEmailTemplate(booking, client, driver, vendor, settings) {
        const companyName = settings.companyName || 'TAT IFM Services';
        const companyContact = settings.companyContact || '+91-XXX-XXX-XXXX';
        const companyEmail = settings.companyEmail || 'info@tatifm.com';
        
        const subject = `Booking Confirmation - ${booking.id} | ${companyName}`;
        
        let emailBody = `Dear ${client.name || client.companyName},

Thank you for choosing ${companyName}. Your booking has been confirmed and assigned.

BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Booking ID: ${booking.id}
Status: ${booking.status.toUpperCase()}
Vehicle Type: ${booking.vehicleType} (${booking.acOption || 'AC'})
Booking Type: ${booking.bookingType}

TRIP INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Pickup Date & Time: ${formatDate(booking.pickupDateTime)}
Pickup Location: ${booking.pickupLocation}
Drop Location: ${booking.dropLocation}
${booking.returnDateTime ? `Return Date & Time: ${formatDate(booking.returnDateTime)}` : ''}

CUSTOMER DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${booking.customerName}
Phone: ${booking.customerPhone}
Address: ${booking.customerAddress}`;

        if (driver) {
            emailBody += `

DRIVER ASSIGNED:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Driver Name: ${driver.name}
Phone Number: ${driver.phone}
License: ${driver.licenseNumber}
${vendor ? `Vendor: ${vendor.name}` : ''}`;
        }

        if (booking.specialInstructions) {
            emailBody += `

SPECIAL INSTRUCTIONS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${booking.specialInstructions}`;
        }

        emailBody += `

AMOUNT:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Estimated Amount: ${formatCurrency(booking.amount)}
${booking.status === 'completed' ? '(Final bill will be shared after trip completion)' : '(Subject to actual usage and additional charges)'}

IMPORTANT NOTES:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Driver will contact you 15-30 minutes before pickup
• For any changes or queries, please contact us immediately
• Please be ready at pickup location 5 minutes before scheduled time
• Cancellation charges may apply as per our terms & conditions

For any assistance, please contact us:
📞 ${companyContact}
📧 ${companyEmail}
🌐 www.tatifm.com

Thank you for choosing ${companyName}!
We look forward to serving you.

Best regards,
${companyName} Team
"Tested & Trusted"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
This is an automated email. Please do not reply to this email.
For support, contact: ${companyEmail}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

        return {
            to: client.email,
            from: settings.emailFrom || 'bookings@tatifm.com',
            replyTo: settings.emailReplyTo || companyEmail,
            subject: subject,
            body: emailBody
        };
    }

    static showEmailPreviewModal(booking, client, template) {
        const modalBody = `
            <div class="alert alert-info">
                <h6><i class="fas fa-envelope"></i> Email Preview</h6>
                <p class="mb-0">Review the email content before sending to <strong>${client.name || client.companyName}</strong></p>
            </div>

            <div class="card">
                <div class="card-header">
                    <h6 class="mb-0">Email Details</h6>
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-3"><strong>To:</strong></div>
                        <div class="col-md-9">${template.to}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-md-3"><strong>From:</strong></div>
                        <div class="col-md-9">${template.from}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-md-3"><strong>Reply To:</strong></div>
                        <div class="col-md-9">${template.replyTo}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-md-3"><strong>Subject:</strong></div>
                        <div class="col-md-9">${template.subject}</div>
                    </div>
                </div>
            </div>

            <div class="card mt-3">
                <div class="card-header">
                    <h6 class="mb-0">Email Content</h6>
                </div>
                <div class="card-body">
                    <div class="bg-light p-3 rounded" style="max-height: 400px; overflow-y: auto; font-family: monospace; white-space: pre-line; font-size: 0.9em;">
${template.body}
                    </div>
                </div>
            </div>

            <div class="alert alert-warning mt-3">
                <strong>⚠️ Confirmation Required:</strong> 
                Are you sure you want to send this booking confirmation email to ${client.name || client.companyName} at ${template.to}?
            </div>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                <i class="fas fa-times"></i> Cancel
            </button>
            <button type="button" class="btn btn-success" onclick="BookingManager.confirmSendEmail('${booking.id}', ${JSON.stringify(template).replace(/"/g, '&quot;')})">
                <i class="fas fa-paper-plane"></i> Send Email
            </button>
        `;

        const modal = createModal('emailPreviewModal', 'Email Preview & Confirmation', modalBody, modalFooter, 'modal-xl');
        new bootstrap.Modal(modal).show();
    }

    static confirmSendEmail(bookingId, template) {
        // Close preview modal
        const previewModal = bootstrap.Modal.getInstance(document.getElementById('emailPreviewModal'));
        if (previewModal) previewModal.hide();

        // Show sending status
        showToast('Sending email...', 'info');

        // Simulate email sending (replace with actual SendGrid integration)
        setTimeout(() => {
            // Log email for tracking
            const emailLog = {
                id: generateId(),
                bookingId: bookingId,
                to: template.to,
                subject: template.subject,
                sentAt: new Date().toISOString(),
                status: 'sent'
            };

            // Save email log
            const emailLogs = JSON.parse(localStorage.getItem('tatgo_email_logs') || '[]');
            emailLogs.push(emailLog);
            localStorage.setItem('tatgo_email_logs', JSON.stringify(emailLogs));

            showToast('Email sent successfully!', 'success');
            
            // Update booking to mark email sent
            const booking = DataManager.getBookingById(bookingId);
            if (booking) {
                booking.emailSent = true;
                booking.emailSentAt = new Date().toISOString();
                DataManager.updateBooking(bookingId, booking);
            }
        }, 1500);
    }

    // CLIENT UPDATE REVIEW FUNCTIONS

    static reviewClientUpdates(bookingId) {
        const booking = this.currentBookings.find(b => b.id === bookingId);
        if (!booking) {
            showToast('Booking not found', 'error');
            return;
        }

        // Show review modal
        const modalHtml = `
            <div class="modal fade" id="reviewUpdatesModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header bg-warning text-dark">
                            <h5 class="modal-title"><i class="fas fa-bell me-2"></i>Review Client Updates - ${booking.id}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-info">
                                <i class="fas fa-info-circle me-2"></i>
                                <strong>Client has updated this booking.</strong> Please review the changes and confirm to notify the client.
                            </div>
                            
                            ${booking.updateNotification ? `
                                <div class="alert alert-warning">
                                    <strong>Update Details:</strong> ${booking.updateNotification}
                                </div>
                            ` : ''}

                            <div class="card">
                                <div class="card-header">
                                    <h6><i class="fas fa-edit me-2"></i>Updated Booking Details</h6>
                                </div>
                                <div class="card-body">
                                    <div class="row">
                                        <div class="col-md-6">
                                            <p><strong>Customer:</strong> ${booking.customerName}</p>
                                            <p><strong>Phone:</strong> ${booking.customerPhone}</p>
                                            <p><strong>Vehicle Type:</strong> ${booking.vehicleType || 'Not specified'}</p>
                                            <p><strong>AC Option:</strong> ${booking.acOption || 'AC'}</p>
                                        </div>
                                        <div class="col-md-6">
                                            <p><strong>Pickup:</strong> ${formatDate(booking.pickupDateTime)}</p>
                                            ${booking.returnDateTime ? `<p><strong>Return:</strong> ${formatDate(booking.returnDateTime)}</p>` : ''}
                                            <p><strong>Pickup Location:</strong> ${booking.pickupLocation}</p>
                                            ${booking.dropLocation ? `<p><strong>Drop Location:</strong> ${booking.dropLocation}</p>` : ''}
                                        </div>
                                    </div>
                                    ${booking.driverInstructions ? `
                                        <div class="mt-3">
                                            <strong>Driver Instructions:</strong>
                                            <p class="text-muted">${booking.driverInstructions}</p>
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-success" onclick="BookingManager.confirmClientUpdates('${bookingId}')">
                                <i class="fas fa-check me-2"></i>Confirm Updates
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal and show new one
        const existingModal = document.getElementById('reviewUpdatesModal');
        if (existingModal) existingModal.remove();

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('reviewUpdatesModal'));
        modal.show();

        // Clean up on hide
        document.getElementById('reviewUpdatesModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    static confirmClientUpdates(bookingId) {
        // Mark as admin reviewed in both storages
        let adminBookings = JSON.parse(localStorage.getItem('crm_bookings') || '[]');
        const adminIndex = adminBookings.findIndex(b => b.id === bookingId);
        if (adminIndex !== -1) {
            adminBookings[adminIndex].adminReviewed = true;
            adminBookings[adminIndex].adminReviewedAt = new Date().toISOString();
            adminBookings[adminIndex].adminReviewedBy = 'Admin';
            localStorage.setItem('crm_bookings', JSON.stringify(adminBookings));
        }

        let clientBookings = JSON.parse(localStorage.getItem('tatgo_bookings') || '[]');
        const clientIndex = clientBookings.findIndex(b => b.id === bookingId);
        if (clientIndex !== -1) {
            clientBookings[clientIndex].adminReviewed = true;
            clientBookings[clientIndex].adminReviewedAt = new Date().toISOString();
            clientBookings[clientIndex].adminReviewedBy = 'Admin';
            localStorage.setItem('tatgo_bookings', JSON.stringify(clientBookings));
        }

        // Close modal and refresh
        bootstrap.Modal.getInstance(document.getElementById('reviewUpdatesModal')).hide();
        this.loadBookings();
        showToast('Client updates confirmed! Client will be notified of the review.', 'success');
    }

    // INVOICE UPLOAD FUNCTIONALITY
    static uploadInvoice(bookingId) {
        const booking = this.currentBookings.find(b => b.id === bookingId);
        if (!booking) {
            showToast('Booking not found', 'error');
            return;
        }

        const modalHtml = `
            <div class="modal fade" id="uploadInvoiceModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header bg-success text-white">
                            <h5 class="modal-title">
                                <i class="fas fa-file-upload me-2"></i>Upload Invoice - ${booking.id}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-info">
                                <i class="fas fa-info-circle me-2"></i>
                                Upload the invoice for this completed booking. The client will be able to download it from their portal.
                            </div>

                            <div class="card mb-3">
                                <div class="card-header">
                                    <h6><i class="fas fa-info me-2"></i>Booking Details</h6>
                                </div>
                                <div class="card-body">
                                    <div class="row">
                                        <div class="col-md-6">
                                            <p><strong>Customer:</strong> ${booking.customerName}</p>
                                            <p><strong>Phone:</strong> ${booking.customerPhone}</p>
                                            <p><strong>Service:</strong> ${booking.vehicleType}</p>
                                        </div>
                                        <div class="col-md-6">
                                            <p><strong>Pickup Date:</strong> ${formatDate(booking.pickupDateTime)}</p>
                                            <p><strong>Amount:</strong> ${formatCurrency(booking.amount)}</p>
                                            <p><strong>Status:</strong> ${booking.status}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <form id="invoiceUploadForm">
                                <div class="mb-3">
                                    <label for="invoiceFile" class="form-label">Invoice File *</label>
                                    <input type="file" class="form-control" id="invoiceFile" accept=".pdf,.jpg,.jpeg,.png" required>
                                    <div class="form-text">Accepted formats: PDF, JPG, PNG (Max size: 10MB)</div>
                                </div>

                                <div class="mb-3">
                                    <label for="invoiceNumber" class="form-label">Invoice Number *</label>
                                    <input type="text" class="form-control" id="invoiceNumber" placeholder="INV-${booking.id}" required>
                                </div>

                                <div class="mb-3">
                                    <label for="invoiceAmount" class="form-label">Invoice Amount *</label>
                                    <input type="number" class="form-control" id="invoiceAmount" step="0.01" min="0" value="${booking.amount || 0}" required>
                                </div>

                                <div class="mb-3">
                                    <label for="invoiceNotes" class="form-label">Notes</label>
                                    <textarea class="form-control" id="invoiceNotes" rows="3" placeholder="Additional notes for the invoice"></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-success" onclick="BookingManager.processInvoiceUpload('${bookingId}')">
                                <i class="fas fa-upload me-2"></i>Upload Invoice
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if present
        const existingModal = document.getElementById('uploadInvoiceModal');
        if (existingModal) existingModal.remove();

        // Add modal to body and show
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('uploadInvoiceModal'));
        modal.show();

        // Clean up modal when hidden
        document.getElementById('uploadInvoiceModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    static processInvoiceUpload(bookingId) {
        const form = document.getElementById('invoiceUploadForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const fileInput = document.getElementById('invoiceFile');
        const invoiceNumber = document.getElementById('invoiceNumber').value;
        const invoiceAmount = document.getElementById('invoiceAmount').value;
        const invoiceNotes = document.getElementById('invoiceNotes').value;

        if (!fileInput.files || fileInput.files.length === 0) {
            showToast('Please select an invoice file', 'error');
            return;
        }

        const file = fileInput.files[0];
        const maxSize = 10 * 1024 * 1024; // 10MB

        if (file.size > maxSize) {
            showToast('File size must be less than 10MB', 'error');
            return;
        }

        // Create file reader to convert file to base64
        const reader = new FileReader();
        reader.onload = function(e) {
            const fileData = e.target.result;
            
            // Create invoice record
            const invoice = {
                id: generateId(),
                bookingId: bookingId,
                invoiceId: invoiceNumber,
                amount: parseFloat(invoiceAmount),
                fileName: file.name,
                fileSize: file.size,
                fileType: file.type,
                fileData: fileData, // Base64 encoded file
                notes: invoiceNotes,
                status: 'submitted',
                invoiceUrl: `invoice-${bookingId}-${Date.now()}.${file.name.split('.').pop()}`,
                uploadedAt: new Date().toISOString(),
                uploadedBy: 'Admin'
            };

            // Save invoice to storage
            const invoices = JSON.parse(localStorage.getItem('tatgo_invoices') || '[]');
            
            // Remove existing invoice for this booking if any
            const existingIndex = invoices.findIndex(inv => inv.bookingId === bookingId);
            if (existingIndex !== -1) {
                invoices.splice(existingIndex, 1);
            }
            
            invoices.push(invoice);
            localStorage.setItem('tatgo_invoices', JSON.stringify(invoices));

            // Update booking status
            const booking = DataManager.getBookingById(bookingId);
            if (booking) {
                booking.invoiceStatus = 'submitted';
                booking.invoiceSubmittedAt = new Date().toISOString();
                DataManager.updateBooking(bookingId, booking);
            }

            // Close modal and refresh
            bootstrap.Modal.getInstance(document.getElementById('uploadInvoiceModal')).hide();
            BookingManager.loadBookings();
            showToast('Invoice uploaded successfully! Client can now download it from their portal.', 'success');
        };

        reader.onerror = function() {
            showToast('Error reading file. Please try again.', 'error');
        };

        // Read file as data URL (base64)
        reader.readAsDataURL(file);
    }

    // TAT CALCULATION HELPER
    static calculateTAT(booking) {
        if (!booking.tatStart || !booking.driverId) return '0.0';
        
        const startTime = new Date(booking.tatStart);
        const assignedTime = new Date(booking.assignedAt || booking.updatedAt);
        const tatHours = ((assignedTime - startTime) / (1000 * 60 * 60)).toFixed(1);
        
        return tatHours;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    BookingManager.init();
});
