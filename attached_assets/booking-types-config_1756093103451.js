// Booking Types and Vehicle Configuration for TatGO Client Portal
// Updated according to user requirements

class BookingTypesConfig {
    // Car Rental Booking Configuration
    static CAR_RENTAL_CONFIG = {
        bookingTypes: [
            { value: 'one-way-trip', label: 'One Way Trip' },
            { value: 'outstation-trip', label: 'Outstation Trip' }
        ],
        vehicleTypes: [
            'Innova Crysta',
            'Premium Cars',
            'Luxury Cars',
            'Force Urbania',
            'KIA Carnival',
            'Tempo Traveller',
            'Bus 18 Seater',
            'Bus 21 Seater',
            'Bus 26 Seater',
            'Bus 32 Seater',
            'Bus 42 Seater',
            'Bus 49 Seater'
        ]
    };

    // Airport Transfer Configuration
    static AIRPORT_TRANSFER_CONFIG = {
        bookingTypes: [
            { value: 'airport-pickup', label: 'Airport Pickup' },
            { value: 'airport-drop', label: 'Airport Drop' },
            { value: 'airport-transfer-escort', label: 'Airport Transfer with Escort' },
            { value: 'airport-transfer-return', label: 'Airport Transfer with Return' }
        ],
        vehicleTypes: [
            'Innova Crysta',
            'Premium Cars',
            'Luxury Cars',
            'Force Urbania',
            'KIA Carnival',
            'Tempo Traveller',
            'Bus 18 Seater',
            'Bus 21 Seater',
            'Bus 26 Seater',
            'Bus 32 Seater',
            'Bus 42 Seater',
            'Bus 49 Seater'
        ]
    };

    // Adhoc Services Configuration
    static ADHOC_SERVICES_CONFIG = {
        bookingTypes: [
            { value: 'pickup', label: 'Pickup' },
            { value: 'drop', label: 'Drop' },
            { value: 'escort-pickup', label: 'Escort Pickup' },
            { value: 'escort-drop', label: 'Escort Drop' },
            { value: 'custom-trip', label: 'Custom Trip' }
        ],
        vehicleTypes: [
            'Innova Crysta',
            'Tempo Traveller',
            'Bus 18 Seater',
            'Bus 21 Seater'
        ]
    };

    // Request Quote Configuration
    static REQUEST_QUOTE_CONFIG = {
        bookingTypes: [
            { value: 'one-way-trip', label: 'One Way Trip' },
            { value: 'outstation-trip', label: 'Outstation Trip' }
        ],
        vehicleTypes: [
            'Innova Crysta',
            'Premium Cars',
            'Luxury Cars',
            'Force Urbania',
            'KIA Carnival',
            'Tempo Traveller',
            'Bus 18 Seater',
            'Bus 21 Seater',
            'Bus 26 Seater',
            'Bus 32 Seater',
            'Bus 42 Seater',
            'Bus 49 Seater'
        ]
    };

    // Helper methods
    static getConfigForCategory(category) {
        switch (category) {
            case 'car-rental':
                return this.CAR_RENTAL_CONFIG;
            case 'airport-transfer':
                return this.AIRPORT_TRANSFER_CONFIG;
            case 'adhoc-services':
                return this.ADHOC_SERVICES_CONFIG;
            case 'request-quote':
                return this.REQUEST_QUOTE_CONFIG;
            default:
                return this.CAR_RENTAL_CONFIG;
        }
    }

    static getVehicleTypesHtml(category) {
        const config = this.getConfigForCategory(category);
        return config.vehicleTypes.map(vehicle => 
            `<option value="${vehicle}">${vehicle}</option>`
        ).join('');
    }

    static getBookingTypesHtml(category) {
        const config = this.getConfigForCategory(category);
        return config.bookingTypes.map(type => 
            `<option value="${type.value}">${type.label}</option>`
        ).join('');
    }

    // Validation for mobile numbers
    static validateMobileNumber(phone) {
        // Remove all non-digit characters
        const cleanPhone = phone.replace(/\D/g, '');
        
        // Check if it's a valid Indian mobile number (10 digits)
        if (cleanPhone.length === 10 && /^[6-9]/.test(cleanPhone)) {
            return { valid: true, formatted: '+91 ' + cleanPhone };
        }
        
        // Check if it already includes country code
        if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) {
            const number = cleanPhone.substring(2);
            if (/^[6-9]/.test(number)) {
                return { valid: true, formatted: '+91 ' + number };
            }
        }
        
        return { valid: false, error: 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9' };
    }

    // Form field names mapping
    static getCustomerFieldName(category) {
        return category === 'adhoc-services' ? 'Employee Name' : 'Customer Name';
    }

    static getPhoneFieldName(category) {
        return category === 'adhoc-services' ? 'Employee Number' : 'Contact Number';
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BookingTypesConfig;
}