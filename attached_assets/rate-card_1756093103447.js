/**
 * Rate Card Management System
 * Handles client-specific rate cards with advanced calculator features
 */

class RateCardManager {
    constructor() {
        this.rateCard = null;
        this.calculator = null;
        this.init();
    }

    init() {
        this.loadRateCard();
        this.setupCalculator();
        this.bindEvents();
    }

    async loadRateCard() {
        try {
            const response = await fetch('/api/client/rate-card', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (response.ok) {
                this.rateCard = await response.json();
                this.renderRateCard();
            } else if (response.status === 404) {
                this.renderNoRateCard();
            } else {
                throw new Error('Failed to load rate card');
            }
        } catch (error) {
            console.error('Error loading rate card:', error);
            this.renderError();
        }
    }

    renderRateCard() {
        const container = document.getElementById('rate-card-container');
        if (!container) return;

        container.innerHTML = `
            <div class="card shadow-lg border-0">
                <div class="card-header bg-gradient text-white p-4">
                    <div class="row align-items-center">
                        <div class="col">
                            <h3 class="mb-0 fw-bold">
                                <i class="fas fa-calculator me-2"></i>
                                ${this.rateCard.name}
                            </h3>
                            <p class="mb-0 opacity-75">${this.rateCard.description || 'Personalized rates for your account'}</p>
                        </div>
                        <div class="col-auto">
                            <span class="badge bg-success fs-6 px-3 py-2">
                                <i class="fas fa-check-circle me-1"></i>Active
                            </span>
                        </div>
                    </div>
                </div>
                
                <div class="card-body p-0">
                    <!-- Calculator Section -->
                    <div class="row g-0">
                        <div class="col-lg-5 bg-light">
                            <div class="p-4">
                                <h5 class="fw-bold mb-3 text-primary">
                                    <i class="fas fa-calculator me-2"></i>Trip Calculator
                                </h5>
                                ${this.renderCalculator()}
                            </div>
                        </div>
                        
                        <div class="col-lg-7">
                            <div class="p-4">
                                <h5 class="fw-bold mb-3 text-primary">
                                    <i class="fas fa-list-alt me-2"></i>Rate Card Details
                                </h5>
                                ${this.renderRateTable()}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.initializeCalculatorFunctionality();
    }

    renderCalculator() {
        return `
            <form id="trip-calculator" class="needs-validation" novalidate>
                <div class="mb-3">
                    <label class="form-label fw-semibold">Service Type</label>
                    <select class="form-select" id="calc-service-type" required>
                        <option value="">Select Service Type</option>
                        ${this.getUniqueServiceTypes().map(type => 
                            `<option value="${type}">${type}</option>`
                        ).join('')}
                    </select>
                </div>
                
                <div class="mb-3">
                    <label class="form-label fw-semibold">Vehicle Type</label>
                    <select class="form-select" id="calc-cab-type" required disabled>
                        <option value="">Select Vehicle Type</option>
                    </select>
                </div>
                
                <div class="mb-3">
                    <label class="form-label fw-semibold">AC Type</label>
                    <select class="form-select" id="calc-ac-type" required disabled>
                        <option value="">Select AC Type</option>
                    </select>
                </div>
                
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-semibold">Extra KM</label>
                        <input type="number" class="form-control" id="calc-extra-km" value="0" min="0">
                        <small class="text-muted">Additional kilometers</small>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-semibold">Extra Hours</label>
                        <input type="number" class="form-control" id="calc-extra-hrs" value="0" min="0">
                        <small class="text-muted">Additional hours</small>
                    </div>
                </div>
                
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-semibold">Day DA</label>
                        <input type="number" class="form-control" id="calc-da-day" value="0" min="0">
                        <small class="text-muted">Day allowance</small>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label fw-semibold">Night DA</label>
                        <input type="number" class="form-control" id="calc-da-night" value="0" min="0">
                        <small class="text-muted">Night allowance</small>
                    </div>
                </div>
                
                <button type="button" class="btn btn-primary w-100 btn-lg" id="calculate-cost">
                    <i class="fas fa-calculator me-2"></i>Calculate Cost
                </button>
                
                <!-- Results -->
                <div id="calculation-result" class="mt-4" style="display: none;">
                    <div class="card bg-success text-white">
                        <div class="card-body text-center">
                            <h4 class="mb-0">
                                <i class="fas fa-rupee-sign me-1"></i>
                                <span id="total-cost">0</span>
                            </h4>
                            <small>Estimated Total Cost</small>
                        </div>
                    </div>
                    
                    <div class="mt-3">
                        <h6 class="fw-bold">Cost Breakdown:</h6>
                        <div id="cost-breakdown" class="small"></div>
                    </div>
                    
                    <button type="button" class="btn btn-outline-primary w-100 mt-3" id="book-with-rates">
                        <i class="fas fa-plus-circle me-2"></i>Book Trip with These Rates
                    </button>
                </div>
            </form>
        `;
    }

    renderRateTable() {
        if (!this.rateCard || !this.rateCard.items || this.rateCard.items.length === 0) {
            return `
                <div class="text-center text-muted py-5">
                    <i class="fas fa-table fa-3x mb-3 opacity-50"></i>
                    <p>No rate items available</p>
                </div>
            `;
        }

        return `
            <div class="table-responsive">
                <table class="table table-hover table-striped">
                    <thead class="table-dark">
                        <tr>
                            <th>Service Type</th>
                            <th>Vehicle</th>
                            <th>AC Type</th>
                            <th>Slab Rate</th>
                            <th>Extra KM</th>
                            <th>Extra Hrs</th>
                            <th>DA Day</th>
                            <th>DA Night</th>
                            <th>Toll Fees</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.rateCard.items.map((item, index) => `
                            <tr class="rate-item" data-index="${index}">
                                <td class="fw-semibold">${item.serviceType}</td>
                                <td>
                                    <span class="badge bg-primary">${item.cabType}</span>
                                </td>
                                <td>
                                    <span class="badge ${item.acType === 'AC' ? 'bg-info' : 'bg-secondary'}">${item.acType}</span>
                                </td>
                                <td class="fw-bold text-success">₹${parseFloat(item.slabRate).toLocaleString('en-IN')}</td>
                                <td>₹${parseFloat(item.extraKm).toLocaleString('en-IN')}</td>
                                <td>₹${parseFloat(item.extraHrs).toLocaleString('en-IN')}</td>
                                <td>₹${parseFloat(item.daDay).toLocaleString('en-IN')}</td>
                                <td>₹${parseFloat(item.daNight).toLocaleString('en-IN')}</td>
                                <td><small class="text-muted">${item.tollFees}</small></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            <div class="mt-4 p-3 bg-light rounded">
                <h6 class="fw-bold text-primary mb-2">
                    <i class="fas fa-info-circle me-2"></i>Additional Information
                </h6>
                <div class="row text-sm">
                    <div class="col-md-4">
                        <strong>Toll Fees:</strong> ${this.rateCard.items[0]?.tollFees || 'As Per Actuals'}
                    </div>
                    <div class="col-md-4">
                        <strong>Parking:</strong> ${this.rateCard.items[0]?.parkingFees || 'As Per Actuals'}
                    </div>
                    <div class="col-md-4">
                        <strong>Interstate Tax:</strong> ${this.rateCard.items[0]?.interstateTax || 'As Per Actuals'}
                    </div>
                </div>
            </div>
        `;
    }

    renderNoRateCard() {
        const container = document.getElementById('rate-card-container');
        if (!container) return;

        container.innerHTML = `
            <div class="card shadow-lg border-0">
                <div class="card-body text-center py-5">
                    <i class="fas fa-calculator fa-4x text-muted mb-4"></i>
                    <h4 class="text-muted mb-3">No Rate Card Available</h4>
                    <p class="text-muted mb-4">Your personalized rate card is being prepared by our team. Please contact support for immediate pricing information.</p>
                    <div class="row justify-content-center">
                        <div class="col-md-8">
                            <div class="alert alert-info">
                                <i class="fas fa-info-circle me-2"></i>
                                <strong>What's Next?</strong> Once your rate card is approved by our admin team, you'll be able to:
                                <ul class="mt-2 mb-0 text-start">
                                    <li>View personalized pricing for all services</li>
                                    <li>Use the interactive cost calculator</li>
                                    <li>Book trips with pre-approved rates</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <button class="btn btn-primary btn-lg" onclick="Utils.showToast('Contact our support team for rate card setup', 'info')">
                        <i class="fas fa-phone me-2"></i>Contact Support
                    </button>
                </div>
            </div>
        `;
    }

    renderError() {
        const container = document.getElementById('rate-card-container');
        if (!container) return;

        container.innerHTML = `
            <div class="card shadow-lg border-danger">
                <div class="card-body text-center py-5">
                    <i class="fas fa-exclamation-triangle fa-4x text-danger mb-4"></i>
                    <h4 class="text-danger mb-3">Unable to Load Rate Card</h4>
                    <p class="text-muted mb-4">There was an error loading your rate card. Please try refreshing the page or contact support.</p>
                    <button class="btn btn-outline-primary" onclick="location.reload()">
                        <i class="fas fa-redo me-2"></i>Refresh Page
                    </button>
                </div>
            </div>
        `;
    }

    getUniqueServiceTypes() {
        if (!this.rateCard || !this.rateCard.items) return [];
        return [...new Set(this.rateCard.items.map(item => item.serviceType))];
    }

    getVehicleTypes(serviceType) {
        if (!this.rateCard || !this.rateCard.items) return [];
        return [...new Set(this.rateCard.items
            .filter(item => item.serviceType === serviceType)
            .map(item => item.cabType))];
    }

    getAcTypes(serviceType, cabType) {
        if (!this.rateCard || !this.rateCard.items) return [];
        return [...new Set(this.rateCard.items
            .filter(item => item.serviceType === serviceType && item.cabType === cabType)
            .map(item => item.acType))];
    }

    getRateItem(serviceType, cabType, acType) {
        if (!this.rateCard || !this.rateCard.items) return null;
        return this.rateCard.items.find(item => 
            item.serviceType === serviceType && 
            item.cabType === cabType && 
            item.acType === acType
        );
    }

    initializeCalculatorFunctionality() {
        const serviceTypeSelect = document.getElementById('calc-service-type');
        const cabTypeSelect = document.getElementById('calc-cab-type');
        const acTypeSelect = document.getElementById('calc-ac-type');
        const calculateBtn = document.getElementById('calculate-cost');
        const bookBtn = document.getElementById('book-with-rates');

        // Service type change
        serviceTypeSelect?.addEventListener('change', (e) => {
            const serviceType = e.target.value;
            const vehicleTypes = this.getVehicleTypes(serviceType);
            
            cabTypeSelect.innerHTML = '<option value="">Select Vehicle Type</option>';
            vehicleTypes.forEach(type => {
                cabTypeSelect.innerHTML += `<option value="${type}">${type}</option>`;
            });
            
            cabTypeSelect.disabled = !serviceType;
            acTypeSelect.disabled = true;
            acTypeSelect.innerHTML = '<option value="">Select AC Type</option>';
        });

        // Vehicle type change
        cabTypeSelect?.addEventListener('change', (e) => {
            const serviceType = serviceTypeSelect.value;
            const cabType = e.target.value;
            const acTypes = this.getAcTypes(serviceType, cabType);
            
            acTypeSelect.innerHTML = '<option value="">Select AC Type</option>';
            acTypes.forEach(type => {
                acTypeSelect.innerHTML += `<option value="${type}">${type}</option>`;
            });
            
            acTypeSelect.disabled = !cabType;
        });

        // Calculate cost
        calculateBtn?.addEventListener('click', () => {
            this.calculateCost();
        });

        // Book with rates
        bookBtn?.addEventListener('click', () => {
            this.bookWithCalculatedRates();
        });
    }

    calculateCost() {
        const serviceType = document.getElementById('calc-service-type').value;
        const cabType = document.getElementById('calc-cab-type').value;
        const acType = document.getElementById('calc-ac-type').value;
        const extraKm = parseInt(document.getElementById('calc-extra-km').value) || 0;
        const extraHrs = parseInt(document.getElementById('calc-extra-hrs').value) || 0;
        const daDay = parseInt(document.getElementById('calc-da-day').value) || 0;
        const daNight = parseInt(document.getElementById('calc-da-night').value) || 0;

        if (!serviceType || !cabType || !acType) {
            Utils.showToast('Please select all required fields', 'warning');
            return;
        }

        const rateItem = this.getRateItem(serviceType, cabType, acType);
        if (!rateItem) {
            Utils.showToast('Rate not found for selected configuration', 'error');
            return;
        }

        // Calculate total cost
        const slabRate = parseFloat(rateItem.slabRate);
        const extraKmCost = extraKm * parseFloat(rateItem.extraKm);
        const extraHrsCost = extraHrs * parseFloat(rateItem.extraHrs);
        const daDayCost = daDay * parseFloat(rateItem.daDay);
        const daNightCost = daNight * parseFloat(rateItem.daNight);

        const totalCost = slabRate + extraKmCost + extraHrsCost + daDayCost + daNightCost;

        // Display result
        document.getElementById('total-cost').textContent = totalCost.toLocaleString('en-IN');
        
        const breakdown = `
            <div class="row text-sm">
                <div class="col-6">Slab Rate:</div>
                <div class="col-6 text-end">₹${slabRate.toLocaleString('en-IN')}</div>
                ${extraKmCost > 0 ? `
                    <div class="col-6">Extra KM (${extraKm}):</div>
                    <div class="col-6 text-end">₹${extraKmCost.toLocaleString('en-IN')}</div>
                ` : ''}
                ${extraHrsCost > 0 ? `
                    <div class="col-6">Extra Hours (${extraHrs}):</div>
                    <div class="col-6 text-end">₹${extraHrsCost.toLocaleString('en-IN')}</div>
                ` : ''}
                ${daDayCost > 0 ? `
                    <div class="col-6">Day DA (${daDay}):</div>
                    <div class="col-6 text-end">₹${daDayCost.toLocaleString('en-IN')}</div>
                ` : ''}
                ${daNightCost > 0 ? `
                    <div class="col-6">Night DA (${daNight}):</div>
                    <div class="col-6 text-end">₹${daNightCost.toLocaleString('en-IN')}</div>
                ` : ''}
            </div>
            <hr>
            <div class="row fw-bold">
                <div class="col-6">Total:</div>
                <div class="col-6 text-end">₹${totalCost.toLocaleString('en-IN')}</div>
            </div>
        `;

        document.getElementById('cost-breakdown').innerHTML = breakdown;
        document.getElementById('calculation-result').style.display = 'block';

        // Store calculation for booking
        this.lastCalculation = {
            serviceType,
            cabType,
            acType,
            extraKm,
            extraHrs,
            daDay,
            daNight,
            totalCost,
            rateItem
        };
    }

    bookWithCalculatedRates() {
        if (!this.lastCalculation) {
            Utils.showToast('Please calculate cost first', 'warning');
            return;
        }

        // Pre-fill booking form with calculated values
        if (typeof BookingManager !== 'undefined') {
            BookingManager.presetCalculatedBooking(this.lastCalculation);
            Utils.showToast('Booking form pre-filled with calculated rates', 'success');
        } else {
            Utils.showToast('Booking system not available', 'error');
        }
    }

    bindEvents() {
        // Add any additional event bindings here
    }

    // Method to refresh rate card data
    async refresh() {
        await this.loadRateCard();
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('client') && document.getElementById('rate-card-container')) {
        window.rateCardManager = new RateCardManager();
    }
});