/**
 * Client-Specific Rate Card System
 * Shows admin-approved rates for the logged-in client
 */

class ClientRateCard {
    static init() {
        console.log('ClientRateCard system initialized');
    }

    static showRateCard() {
        // Get current client data
        const currentClient = ClientPortal.currentClient;
        if (!currentClient) {
            showToast('Please login to view your rate card', 'warning');
            return;
        }

        // Get client-specific rates
        const clientRates = this.getClientRates(currentClient.id);
        
        if (!clientRates || clientRates.length === 0) {
            showToast('No approved rates found for your account. Please contact admin.', 'info');
            return;
        }

        this.displayRateCardModal(currentClient, clientRates);
    }

    static getClientRates(clientId) {
        try {
            // Get rates from localStorage or database
            const allRates = JSON.parse(localStorage.getItem('tatgo_client_rates') || '[]');
            
            // Filter rates for the specific client
            const clientRates = allRates.filter(rate => 
                rate.clientId === clientId && rate.status === 'approved'
            );

            // If no specific rates found, get default rates for client type
            if (clientRates.length === 0) {
                const client = JSON.parse(localStorage.getItem('tatgo_clients') || '[]')
                    .find(c => c.id === clientId);
                
                if (client) {
                    return this.getDefaultRatesByClientType(client.clientType || 'corporate');
                }
            }

            return clientRates;
        } catch (error) {
            console.error('Error fetching client rates:', error);
            return this.getDefaultRates();
        }
    }

    static getDefaultRatesByClientType(clientType) {
        // Corporate client rates
        const corporateRates = [
            {
                id: '1', serviceType: '4 Hrs / 40 Km', cabType: 'Sedan', acOption: 'AC', 
                baseRate: 1200, extraKm: 15, extraHr: 150, dayAllowance: 100, nightAllowance: 100, 
                tollFees: 'As Per Actuals', parkingFees: 'As Per Actuals', interstatePermit: 'As Per Actuals', gst: '5%'
            },
            {
                id: '2', serviceType: '8 Hrs / 80 Km', cabType: 'Sedan', acOption: 'AC', 
                baseRate: 2100, extraKm: 15, extraHr: 150, dayAllowance: 100, nightAllowance: 100, 
                tollFees: 'As Per Actuals', parkingFees: 'As Per Actuals', interstatePermit: 'As Per Actuals', gst: '5%'
            },
            {
                id: '3', serviceType: 'Airport Pickup', cabType: 'Sedan', acOption: 'AC', 
                baseRate: 1800, extraKm: 0, extraHr: 0, dayAllowance: 0, nightAllowance: 100, 
                tollFees: 110, parkingFees: 'As Per Actuals', interstatePermit: 'NA', gst: '5%'
            },
            {
                id: '4', serviceType: 'Airport Drop', cabType: 'Crysta', acOption: 'AC', 
                baseRate: 2800, extraKm: 0, extraHr: 0, dayAllowance: 0, nightAllowance: 150, 
                tollFees: 110, parkingFees: 'As Per Actuals', interstatePermit: 'NA', gst: '5%'
            },
            {
                id: '5', serviceType: 'Airport Escort', cabType: 'Crysta', acOption: 'AC', 
                baseRate: 4600, extraKm: 0, extraHr: 0, dayAllowance: 0, nightAllowance: 150, 
                tollFees: 110, parkingFees: 'As Per Actuals', interstatePermit: 'NA', gst: '5%'
            },
            {
                id: '6', serviceType: 'Outstation', cabType: 'Tempo Traveller', acOption: 'AC', 
                baseRate: 6000, extraKm: 20, extraHr: 0, dayAllowance: 500, nightAllowance: 500, 
                tollFees: 'As Per Actuals', parkingFees: 'As Per Actuals', interstatePermit: 'As Per Actuals', gst: '5%'
            },
            {
                id: '7', serviceType: 'ETS', cabType: 'Sedan', acOption: 'AC', 
                baseRate: 825, extraKm: 0, extraHr: 0, dayAllowance: 0, nightAllowance: 0, 
                tollFees: 0, parkingFees: 0, interstatePermit: 0, gst: '5%'
            },
            {
                id: '8', serviceType: 'ETS - Esc', cabType: 'Sedan', acOption: 'AC', 
                baseRate: 825, extraKm: 0, extraHr: 0, dayAllowance: 0, nightAllowance: 0, 
                tollFees: 0, parkingFees: 0, interstatePermit: 0, gst: '5%'
            }
        ];

        // Individual client rates (typically higher)
        const individualRates = corporateRates.map(rate => ({
            ...rate,
            baseRate: Math.round(rate.baseRate * 1.2), // 20% higher for individual clients
            extraKm: Math.round(rate.extraKm * 1.2),
            extraHr: Math.round(rate.extraHr * 1.2)
        }));

        return clientType === 'individual' ? individualRates : corporateRates;
    }

    static getDefaultRates() {
        return this.getDefaultRatesByClientType('corporate');
    }

    static displayRateCardModal(client, rates) {
        const modalHtml = `
            <div class="modal fade" id="clientRateCardModal" tabindex="-1" aria-hidden="true">
                <div class="modal-dialog modal-xl">
                    <div class="modal-content">
                        <div class="modal-header rate-card-header">
                            <h5 class="modal-title">
                                <i class="fas fa-calculator me-2"></i>
                                Rate Card - ${client.companyName || client.contactPerson}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-0">
                            <div class="client-rate-card">
                                <div class="p-4">
                                    <div class="row mb-3">
                                        <div class="col-md-6">
                                            <h6><i class="fas fa-building me-2"></i>Client: ${client.companyName || 'Individual'}</h6>
                                            <p class="text-muted mb-0">${client.contactPerson} | ${client.phone}</p>
                                        </div>
                                        <div class="col-md-6 text-end">
                                            <h6><i class="fas fa-calendar me-2"></i>Effective Date: ${new Date().toLocaleDateString()}</h6>
                                            <p class="text-muted mb-0">Valid until further notice</p>
                                        </div>
                                    </div>
                                </div>
                                
                                <div class="table-responsive">
                                    <table class="table rate-card-table mb-0">
                                        <thead>
                                            <tr>
                                                <th style="width: 5%;">Sl No</th>
                                                <th style="width: 15%;">Service Type</th>
                                                <th style="width: 10%;">Cab Type</th>
                                                <th style="width: 8%;">Non AC / Slab Rate</th>
                                                <th style="width: 8%;">Extra Km</th>
                                                <th style="width: 8%;">Extra Hrs</th>
                                                <th style="width: 8%;">DA -Day</th>
                                                <th style="width: 8%;">DA - Night</th>
                                                <th style="width: 10%;">Toll Fees</th>
                                                <th style="width: 10%;">Parking Fees</th>
                                                <th style="width: 10%;">Interstate Tax & permit</th>
                                                <th style="width: 5%;">GST</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${rates.map((rate, index) => this.generateRateRow(rate, index + 1)).join('')}
                                        </tbody>
                                    </table>
                                </div>
                                
                                <div class="p-4 bg-light">
                                    <div class="row">
                                        <div class="col-md-6">
                                            <h6 class="text-primary"><i class="fas fa-info-circle me-2"></i>Important Notes:</h6>
                                            <ul class="list-unstyled text-muted small">
                                                <li>• All rates are in Indian Rupees (INR)</li>
                                                <li>• GST will be charged extra as applicable</li>
                                                <li>• Toll and parking charges are additional</li>
                                                <li>• Rates subject to change with prior notice</li>
                                            </ul>
                                        </div>
                                        <div class="col-md-6">
                                            <h6 class="text-primary"><i class="fas fa-phone me-2"></i>Contact Information:</h6>
                                            <p class="text-muted small mb-1">
                                                <i class="fas fa-phone me-1"></i>+91 9620 909040
                                            </p>
                                            <p class="text-muted small mb-1">
                                                <i class="fas fa-envelope me-1"></i>tatifmservices@gmail.com
                                            </p>
                                            <p class="text-muted small mb-0">
                                                <i class="fas fa-map-marker-alt me-1"></i>Bengaluru, Karnataka
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">
                                <i class="fas fa-times me-2"></i>Close
                            </button>
                            <button type="button" class="btn btn-primary" onclick="ClientRateCard.downloadRateCard()">
                                <i class="fas fa-download me-2"></i>Download PDF
                            </button>
                            <button type="button" class="btn btn-success" onclick="ClientRateCard.shareRateCard()">
                                <i class="fas fa-share me-2"></i>Share
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('clientRateCardModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('clientRateCardModal'));
        modal.show();

        // Auto-remove modal on hide
        document.getElementById('clientRateCardModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    static generateRateRow(rate, slNo) {
        return `
            <tr>
                <td>${slNo}</td>
                <td class="service-type">
                    ${rate.serviceType}
                    <i class="fas fa-info-circle terms-icon" 
                       onclick="ClientRateCard.showTermsAndConditions('${rate.serviceType}')" 
                       title="View Terms & Conditions"></i>
                </td>
                <td>${rate.cabType}</td>
                <td class="rate-amount">${rate.baseRate}</td>
                <td>${rate.extraKm}</td>
                <td>${rate.extraHr}</td>
                <td>${rate.dayAllowance}</td>
                <td>${rate.nightAllowance}</td>
                <td>${rate.tollFees}</td>
                <td>${rate.parkingFees}</td>
                <td>${rate.interstatePermit}</td>
                <td>${rate.gst}</td>
            </tr>
        `;
    }

    static showTermsAndConditions(serviceType) {
        const termsData = {
            '4 Hrs / 40 Km': {
                title: '4 Hours / 40 Km Package Terms',
                terms: [
                    'Package valid for 4 hours and 40 kilometers within city limits',
                    'Extra charges apply beyond included time/distance',
                    'Waiting time: First 15 minutes free, then ₹2 per minute',
                    'Night charges (10 PM - 6 AM): Additional ₹100',
                    'Cancellation: Free up to 1 hour before pickup'
                ]
            },
            '8 Hrs / 80 Km': {
                title: '8 Hours / 80 Km Package Terms',
                terms: [
                    'Package valid for 8 hours and 80 kilometers within city limits',
                    'Extra charges apply beyond included time/distance',
                    'Waiting time: First 30 minutes free, then ₹2 per minute',
                    'Night charges (10 PM - 6 AM): Additional ₹100',
                    'Cancellation: Free up to 2 hours before pickup'
                ]
            },
            'Airport Pickup': {
                title: 'Airport Pickup Service Terms',
                terms: [
                    'Driver will wait up to 60 minutes after flight landing',
                    'Flight tracking included for delays',
                    'Meet & greet service at arrival gate',
                    'Toll charges included in base rate',
                    'Cancellation: Free up to 3 hours before pickup'
                ]
            },
            'Airport Drop': {
                title: 'Airport Drop Service Terms',
                terms: [
                    'Pickup timing calculated for 2-hour pre-departure arrival',
                    'Direct route to airport terminal',
                    'Toll charges included in base rate',
                    'Real-time traffic monitoring',
                    'Cancellation: Free up to 3 hours before pickup'
                ]
            },
            'Outstation': {
                title: 'Outstation Travel Terms',
                terms: [
                    'Minimum 2 days billing for outstation trips',
                    'Driver allowance: ₹500 per day',
                    'Accommodation arranged for driver (client responsibility)',
                    'Toll, parking, and state permits extra',
                    'Return journey charges apply even if empty'
                ]
            },
            'ETS': {
                title: 'Employee Transport Service Terms',
                terms: [
                    'Fixed route and timing',
                    'Monthly billing cycle',
                    'No extra charges for waiting',
                    'Substitute vehicle in case of breakdown',
                    'Monthly contract minimum'
                ]
            }
        };

        const serviceTerms = termsData[serviceType] || {
            title: 'General Terms & Conditions',
            terms: [
                'All rates are inclusive of fuel and driver charges',
                'GST applicable as per government rates',
                'Payment terms: As per agreement',
                'Vehicle type subject to availability',
                'Contact support for any clarifications'
            ]
        };

        const termsModal = `
            <div class="modal fade" id="termsModal" tabindex="-1" aria-hidden="true">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title">
                                <i class="fas fa-file-contract me-2"></i>
                                ${serviceTerms.title}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <ul class="list-group list-group-flush">
                                ${serviceTerms.terms.map(term => `
                                    <li class="list-group-item border-0 px-0">
                                        <i class="fas fa-check-circle text-success me-2"></i>
                                        ${term}
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing terms modal
        const existingTermsModal = document.getElementById('termsModal');
        if (existingTermsModal) existingTermsModal.remove();

        // Add new terms modal
        document.body.insertAdjacentHTML('beforeend', termsModal);
        
        // Show terms modal
        const modal = new bootstrap.Modal(document.getElementById('termsModal'));
        modal.show();

        // Auto-remove modal on hide
        document.getElementById('termsModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    static async downloadRateCard() {
        try {
            showToast('Generating PDF...', 'info');
            
            // Load jsPDF if not already loaded
            if (typeof window.jspdf === 'undefined') {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
                document.head.appendChild(script);
                
                await new Promise((resolve, reject) => {
                    script.onload = resolve;
                    script.onerror = reject;
                });
            }
            
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Get current client and rates
            const client = ClientPortal.currentClient;
            const rates = this.getClientRates(client?.id);
            
            if (!rates || rates.length === 0) {
                showToast('No rate data available to download', 'warning');
                return;
            }
            
            // Header with logo space
            doc.setFontSize(18);
            doc.setFont(undefined, 'bold');
            doc.text('TatGO', 20, 25);
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'normal');
            doc.text('Admin Approved Rate Card', 20, 35);
            
            doc.setFontSize(10);
            doc.text('Powered by TAT IFM Services Pvt Ltd', 20, 45);
            
            if (client) {
                doc.setFontSize(12);
                doc.setFont(undefined, 'bold');
                doc.text(`Client: ${client.companyName || client.name}`, 20, 60);
            }
            
            // Contact Info
            doc.setFontSize(9);
            doc.setFont(undefined, 'normal');
            doc.text('Phone: +91 9620 909040 | Email: tatifmservices@gmail.com | Location: Bengaluru, Karnataka', 20, 70);
            
            // Table headers
            let yPos = 90;
            doc.setFontSize(9);
            doc.setFont(undefined, 'bold');
            
            // Draw table header
            doc.rect(20, yPos - 5, 170, 10);
            doc.text('Service Type', 22, yPos);
            doc.text('Vehicle', 65, yPos);
            doc.text('AC', 90, yPos);
            doc.text('Base Rate', 105, yPos);
            doc.text('Extra Km', 130, yPos);
            doc.text('Extra Hr', 155, yPos);
            doc.text('GST', 175, yPos);
            
            yPos += 10;
            
            // Add rate data with alternating row colors
            doc.setFont(undefined, 'normal');
            rates.forEach((rate, index) => {
                if (yPos > 270) {
                    doc.addPage();
                    yPos = 20;
                }
                
                // Alternating row background
                if (index % 2 === 0) {
                    doc.setFillColor(245, 245, 245);
                    doc.rect(20, yPos - 5, 170, 8, 'F');
                }
                
                doc.text(rate.serviceType.substring(0, 20), 22, yPos);
                doc.text(rate.cabType.substring(0, 10), 65, yPos);
                doc.text(rate.acOption, 90, yPos);
                doc.text(`₹${rate.baseRate}`, 105, yPos);
                doc.text(`₹${rate.extraKm}/km`, 130, yPos);
                doc.text(`₹${rate.extraHr}/hr`, 155, yPos);
                doc.text(rate.gst || '5%', 175, yPos);
                yPos += 8;
            });
            
            // Terms section
            yPos += 10;
            doc.setFontSize(10);
            doc.setFont(undefined, 'bold');
            doc.text('Terms & Conditions:', 20, yPos);
            yPos += 5;
            
            doc.setFontSize(8);
            doc.setFont(undefined, 'normal');
            const terms = [
                '• All rates are in Indian Rupees (INR)',
                '• Toll and parking charges are additional',
                '• Night charges applicable (10 PM - 6 AM)',
                '• Cancellation charges may apply',
                '• Rates subject to change with prior notice'
            ];
            
            terms.forEach(term => {
                doc.text(term, 20, yPos);
                yPos += 4;
            });
            
            // Footer
            doc.setFontSize(7);
            doc.text(`Generated on: ${new Date().toLocaleString()} | Valid for: ${client?.companyName || client?.name || 'Client'}`, 105, 285, { align: 'center' });
            
            // Save the PDF
            const fileName = `TatGO_Rate_Card_${(client?.companyName || client?.name || 'Client').replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
            doc.save(fileName);
            
            showToast('Rate card PDF downloaded successfully!', 'success');
            
        } catch (error) {
            console.error('Error generating PDF:', error);
            showToast('Failed to download PDF. Please check your internet connection and try again.', 'error');
        }
    }

    static shareRateCard() {
        const client = ClientPortal.currentClient;
        const shareText = `TatGO Rate Card for ${client.companyName || client.contactPerson}`;
        const shareUrl = window.location.href;

        if (navigator.share) {
            navigator.share({
                title: shareText,
                text: 'View our latest rate card for transportation services',
                url: shareUrl
            }).then(() => {
                showToast('Rate card shared successfully!', 'success');
            }).catch((error) => {
                console.log('Error sharing:', error);
                this.fallbackShare(shareText, shareUrl);
            });
        } else {
            this.fallbackShare(shareText, shareUrl);
        }
    }

    static fallbackShare(text, url) {
        // Copy to clipboard as fallback
        const shareData = `${text}\n${url}`;
        
        if (navigator.clipboard) {
            navigator.clipboard.writeText(shareData).then(() => {
                showToast('Rate card link copied to clipboard!', 'success');
            });
        } else {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = shareData;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showToast('Rate card link copied to clipboard!', 'success');
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    ClientRateCard.init();
});