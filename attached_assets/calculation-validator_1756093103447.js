// Calculation Validator for TatGO v1.0
// Ensures all pricing and TAT calculations are accurate and consistent

class CalculationValidator {
    
    /**
     * Validate booking amount calculation
     */
    static validateBookingAmount(rateId, distance, duration, isNightTravel = false) {
        try {
            // Get the calculated amount
            const calculatedAmount = calculateBookingAmount(rateId, distance, duration, isNightTravel);
            
            // Get rate details for validation
            const rate = DataManager.getRateById(rateId);
            if (!rate) {
                return {
                    isValid: false,
                    error: 'Rate configuration not found',
                    suggestedFix: 'Please check rate card settings'
                };
            }
            
            // Validate numeric inputs
            const numericDistance = parseFloat(distance);
            const numericDuration = parseFloat(duration);
            const baseRate = parseFloat(rate.baseRate);
            
            if (numericDistance <= 0 || numericDuration <= 0 || baseRate <= 0) {
                return {
                    isValid: false,
                    error: 'Invalid input parameters',
                    suggestedFix: 'Distance, duration, and base rate must be positive numbers'
                };
            }
            
            // Manual calculation for verification
            let expectedAmount = baseRate * numericDistance;
            
            // Apply minimum charge
            const minimumCharge = parseFloat(rate.minimumCharge) || 0;
            if (expectedAmount < minimumCharge && minimumCharge > 0) {
                expectedAmount = minimumCharge;
            }
            
            // Add extra hour charges
            const standardHours = Math.ceil(numericDistance / 50); // 50 km/hr
            const extraHourRate = parseFloat(rate.extraHourRate) || 0;
            if (numericDuration > standardHours && extraHourRate > 0) {
                const extraHours = numericDuration - standardHours;
                expectedAmount += extraHours * extraHourRate;
            }
            
            // Apply night charges
            const nightChargePercent = parseFloat(rate.nightChargePercent) || 0;
            if (isNightTravel && nightChargePercent > 0) {
                expectedAmount += expectedAmount * (nightChargePercent / 100);
            }
            
            expectedAmount = Math.round(expectedAmount * 100) / 100;
            
            // Compare calculated vs expected (allow 0.01 difference for rounding)
            const difference = Math.abs(calculatedAmount - expectedAmount);
            const isValid = difference <= 0.01;
            
            return {
                isValid,
                calculatedAmount,
                expectedAmount,
                difference,
                breakdown: {
                    baseAmount: baseRate * numericDistance,
                    minimumCharge: minimumCharge,
                    extraHourCharges: numericDuration > standardHours ? (numericDuration - standardHours) * extraHourRate : 0,
                    nightCharges: isNightTravel ? expectedAmount * (nightChargePercent / 100) : 0
                },
                inputs: {
                    rateId,
                    distance: numericDistance,
                    duration: numericDuration,
                    isNightTravel,
                    rate: rate
                }
            };
            
        } catch (error) {
            return {
                isValid: false,
                error: 'Calculation validation failed: ' + error.message,
                suggestedFix: 'Check calculation function implementation'
            };
        }
    }
    
    /**
     * Validate trip calculation amount
     */
    static validateTripCalculation(slabBase, slabRate, totalKms, totalHours, extraKmsRate, extraHoursRate) {
        try {
            const calculation = BookingManager.calculateTripAmount(slabBase, slabRate, totalKms, totalHours, extraKmsRate, extraHoursRate);
            
            // Validate inputs
            const numericSlabRate = parseFloat(slabRate);
            const numericTotalKms = parseFloat(totalKms);
            const numericTotalHours = parseFloat(totalHours);
            const numericExtraKmsRate = parseFloat(extraKmsRate) || 0;
            const numericExtraHoursRate = parseFloat(extraHoursRate) || 0;
            
            if (numericSlabRate <= 0 || numericTotalKms <= 0 || numericTotalHours <= 0) {
                return {
                    isValid: false,
                    error: 'Invalid trip calculation inputs',
                    suggestedFix: 'Slab rate, kilometers, and hours must be positive numbers'
                };
            }
            
            // Verify total amount calculation
            const expectedTotal = calculation.baseAmount + calculation.extraKmsAmount + calculation.extraHoursAmount;
            const difference = Math.abs(calculation.totalAmount - expectedTotal);
            const isValid = difference <= 0.01;
            
            return {
                isValid,
                calculation,
                expectedTotal,
                difference,
                inputs: {
                    slabBase,
                    slabRate: numericSlabRate,
                    totalKms: numericTotalKms,
                    totalHours: numericTotalHours,
                    extraKmsRate: numericExtraKmsRate,
                    extraHoursRate: numericExtraHoursRate
                }
            };
            
        } catch (error) {
            return {
                isValid: false,
                error: 'Trip calculation validation failed: ' + error.message,
                suggestedFix: 'Check trip calculation function implementation'
            };
        }
    }
    
    /**
     * Validate TAT calculation
     */
    static validateTATCalculation(assignedAt, completedAt, expectedCategory = 'local') {
        try {
            if (!assignedAt || !completedAt) {
                return {
                    isValid: false,
                    error: 'Missing timestamp data for TAT calculation',
                    suggestedFix: 'Ensure assignedAt and completedAt are properly recorded'
                };
            }
            
            const assignedTime = new Date(assignedAt);
            const completedTime = new Date(completedAt);
            
            // Validate dates
            if (isNaN(assignedTime.getTime()) || isNaN(completedTime.getTime())) {
                return {
                    isValid: false,
                    error: 'Invalid date format for TAT calculation',
                    suggestedFix: 'Use valid ISO date strings for timestamps'
                };
            }
            
            // Calculate TAT
            const timeDifferenceMs = completedTime.getTime() - assignedTime.getTime();
            
            if (timeDifferenceMs < 0) {
                return {
                    isValid: false,
                    error: 'Completion time is before assignment time',
                    suggestedFix: 'Check date recording logic for booking status updates'
                };
            }
            
            const tatHours = timeDifferenceMs / (1000 * 60 * 60);
            
            // Expected TAT based on category
            let expectedTATHours = 4; // Default
            switch (expectedCategory) {
                case 'airport-transfer':
                    expectedTATHours = 2;
                    break;
                case 'outstation':
                    expectedTATHours = 24;
                    break;
                case 'local':
                default:
                    expectedTATHours = 4;
                    break;
            }
            
            const isOnTime = tatHours <= expectedTATHours;
            
            return {
                isValid: true,
                tatHours: Math.round(tatHours * 100) / 100,
                expectedTATHours,
                isOnTime,
                delay: isOnTime ? 0 : tatHours - expectedTATHours,
                timeDifferenceMs,
                assignedTime,
                completedTime,
                category: expectedCategory
            };
            
        } catch (error) {
            return {
                isValid: false,
                error: 'TAT calculation validation failed: ' + error.message,
                suggestedFix: 'Check TAT calculation implementation'
            };
        }
    }
    
    /**
     * Validate currency formatting
     */
    static validateCurrencyFormatting(amount) {
        try {
            const numericAmount = parseFloat(amount);
            
            if (isNaN(numericAmount)) {
                return {
                    isValid: false,
                    error: 'Invalid amount for currency formatting',
                    suggestedFix: 'Amount must be a valid number'
                };
            }
            
            const formatted = formatCurrency(numericAmount);
            
            // Check if formatted string contains INR symbol and proper formatting
            const isValidFormat = formatted.includes('₹') && !formatted.includes('NaN');
            
            return {
                isValid: isValidFormat,
                originalAmount: numericAmount,
                formattedAmount: formatted,
                containsINRSymbol: formatted.includes('₹'),
                containsNaN: formatted.includes('NaN')
            };
            
        } catch (error) {
            return {
                isValid: false,
                error: 'Currency formatting validation failed: ' + error.message,
                suggestedFix: 'Check currency formatting function'
            };
        }
    }
    
    /**
     * Run comprehensive calculation audit
     */
    static runCalculationAudit() {
        console.log('🔍 Running TatGO Calculation Audit...');
        
        const auditResults = {
            timestamp: new Date().toISOString(),
            bookingCalculations: [],
            tripCalculations: [],
            tatCalculations: [],
            currencyFormatting: [],
            summary: {
                totalTests: 0,
                passedTests: 0,
                failedTests: 0,
                issues: []
            }
        };
        
        // Test booking calculations with sample data
        const sampleBookingTests = [
            { rateId: 'RATE-001', distance: 50, duration: 2, isNightTravel: false },
            { rateId: 'RATE-001', distance: 25, duration: 1.5, isNightTravel: true },
            { rateId: 'RATE-002', distance: 100, duration: 3, isNightTravel: false }
        ];
        
        sampleBookingTests.forEach((test, index) => {
            const result = this.validateBookingAmount(test.rateId, test.distance, test.duration, test.isNightTravel);
            auditResults.bookingCalculations.push({ testIndex: index, ...result });
            auditResults.summary.totalTests++;
            if (result.isValid) {
                auditResults.summary.passedTests++;
            } else {
                auditResults.summary.failedTests++;
                auditResults.summary.issues.push(`Booking Calc Test ${index}: ${result.error}`);
            }
        });
        
        // Test currency formatting
        const currencyTests = [100, 1500.50, 0, -50, 'invalid', null];
        currencyTests.forEach((test, index) => {
            const result = this.validateCurrencyFormatting(test);
            auditResults.currencyFormatting.push({ testIndex: index, testValue: test, ...result });
            auditResults.summary.totalTests++;
            if (result.isValid) {
                auditResults.summary.passedTests++;
            } else {
                auditResults.summary.failedTests++;
                auditResults.summary.issues.push(`Currency Test ${index}: ${result.error}`);
            }
        });
        
        // Calculate pass rate
        auditResults.summary.passRate = auditResults.summary.totalTests > 0 ? 
            (auditResults.summary.passedTests / auditResults.summary.totalTests * 100).toFixed(1) : 0;
        
        console.log('✅ Calculation Audit Complete');
        console.log(`📊 Pass Rate: ${auditResults.summary.passRate}% (${auditResults.summary.passedTests}/${auditResults.summary.totalTests})`);
        
        if (auditResults.summary.issues.length > 0) {
            console.log('⚠️ Issues Found:');
            auditResults.summary.issues.forEach(issue => console.log(`   - ${issue}`));
        }
        
        return auditResults;
    }
}

// Export for console use
if (typeof window !== 'undefined') {
    window.CalculationValidator = CalculationValidator;
}