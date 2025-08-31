/**
 * Payment System Usage Examples
 * Demonstrates how to use the Payment Dependency Injection system
 */

import { PaymentFactory } from '../payment/payment.factory';
import { paymentService } from '../services/payment.service';
import { PaymentProvider } from '../interfaces/payment.interface';

/**
 * Example 1: Using MercadoPago provider (your current implementation)
 */
async function exampleMercadoPago() {
  console.log('\n=== Example 1: MercadoPago Provider ===');
  
  // Set environment variables
  process.env.PAYMENT_PROVIDER = 'mercadopago';
  process.env.MERCADOPAGO_ACCESS_TOKEN = 'your-access-token';
  process.env.MERCADOPAGO_PUBLIC_KEY = 'your-public-key';
  
  try {
    // Initialize payment service
    await paymentService.initialize();
    
    // Get provider info
    const providerInfo = paymentService.getProviderInfo();
    console.log('Provider:', providerInfo);
    
    // Create a test payment
    const testPayment = await paymentService.createTestPayment(10000); // $100.00 ARS
    if (testPayment.success) {
      console.log('Payment intent created:', testPayment.data?.init_point);
      
      // Verify payment (simulated)
      const verification = await paymentService.verifyPayment(testPayment.data!.id);
      console.log('Payment status:', verification.data?.status);
    }
    
  } catch (error) {
    console.error('MercadoPago example error:', error);
  }
}

/**
 * Example 2: Using Mock provider for testing
 */
async function exampleMockProvider() {
  console.log('\n=== Example 2: Mock Provider (Testing) ===');
  
  // Set environment variables
  process.env.PAYMENT_PROVIDER = 'mock';
  process.env.MOCK_PAYMENT_ALWAYS_SUCCEED = 'true';
  process.env.MOCK_PAYMENT_DELAY = '500';
  
  try {
    // Initialize with mock provider
    const config = PaymentFactory.getPaymentConfig();
    await paymentService.initialize(config);
    
    console.log('Using mock provider for testing');
    
    // Create test payment
    const testPayment = await paymentService.createTestPayment(5000); // $50.00 ARS
    if (testPayment.success) {
      console.log('Mock payment created:', testPayment.data?.id);
      
      // Simulate payment approval after delay
      setTimeout(async () => {
        const verification = await paymentService.verifyPayment(testPayment.data!.id);
        console.log('Mock payment status:', verification.data?.status);
      }, 2000);
    }
    
  } catch (error) {
    console.error('Mock provider example error:', error);
  }
}

/**
 * Example 3: Creating payment from actual order
 */
async function exampleOrderPayment() {
  console.log('\n=== Example 3: Payment from Order ===');
  
  try {
    await paymentService.initialize();
    
    // Simulate order data (replace with actual order from database)
    const mockOrder = {
      id: 123,
      user_id: 'user_456',
      total_amount: 75000, // $750.00 ARS
      shipping_amount: 5000, // $50.00 ARS
      user_email: 'customer@example.com',
      created_at: new Date().toISOString(),
      items: [
        {
          product_id: 'prod_1',
          product_name: 'Panel Solar 400W',
          quantity: 1,
          unit_price: 70000,
          product_image: 'https://example.com/panel.jpg'
        }
      ],
      shipping_address: {
        name: 'Juan Pérez',
        phone: '+54911234567'
      }
    };
    
    // Create payment from order
    const payment = await paymentService.createPaymentFromOrder(mockOrder);
    if (payment.success) {
      console.log('Payment URL:', payment.data?.init_point);
      console.log('External reference:', payment.data?.external_reference);
    }
    
  } catch (error) {
    console.error('Order payment example error:', error);
  }
}

/**
 * Example 4: Switching between providers
 */
async function exampleProviderSwitching() {
  console.log('\n=== Example 4: Provider Switching ===');
  
  try {
    // Start with MercadoPago
    process.env.PAYMENT_PROVIDER = 'mercadopago';
    await paymentService.initialize();
    console.log('Started with:', paymentService.getProviderInfo().name);
    
    // Switch to Mock for testing
    await paymentService.switchProvider('mock');
    console.log('Switched to:', paymentService.getProviderInfo().name);
    
    // Test payment with new provider
    const payment = await paymentService.createTestPayment(1000);
    console.log('Test payment result:', payment.success ? 'Success' : 'Failed');
    
  } catch (error) {
    console.error('Provider switching example error:', error);
  }
}

/**
 * Example 5: Health checks and validation
 */
async function exampleHealthChecks() {
  console.log('\n=== Example 5: Health Checks ===');
  
  try {
    // Check all providers
    const healthResults = await PaymentFactory.healthCheckAll();
    console.log('Health check results:', healthResults);
    
    // Validate configurations
    const configs = [
      PaymentFactory.getPaymentConfig(),
      { provider: 'stripe' as PaymentProvider, stripeSecretKey: 'sk_test_...' },
      { provider: 'paypal' as PaymentProvider, paypalClientId: 'client_id' }
    ];
    
    configs.forEach(config => {
      const validation = PaymentFactory.validateConfig(config);
      console.log(`${config.provider} config:`, validation.valid ? 'Valid' : 'Invalid');
      if (!validation.valid) {
        console.log('Errors:', validation.errors);
      }
    });
    
  } catch (error) {
    console.error('Health checks example error:', error);
  }
}

/**
 * Example 6: Refund processing
 */
async function exampleRefundProcessing() {
  console.log('\n=== Example 6: Refund Processing ===');
  
  try {
    await paymentService.initialize();
    
    // First, create a payment
    const payment = await paymentService.createTestPayment(2000);
    if (!payment.success) {
      console.log('Failed to create test payment for refund');
      return;
    }
    
    const paymentId = payment.data!.id;
    console.log('Created payment for refund:', paymentId);
    
    // Simulate payment approval (for mock provider)
    if (paymentService.getProviderInfo().name === 'mock') {
      // Wait a bit then process refund
      setTimeout(async () => {
        try {
          const refund = await paymentService.refundPayment({
            payment_id: paymentId,
            amount: 1000, // Partial refund: $10.00
            reason: 'requested_by_customer'
          });
          
          if (refund.success) {
            console.log('Refund processed:', refund.data?.id);
            console.log('Refund amount:', refund.data?.amount);
          }
        } catch (refundError) {
          console.error('Refund error:', refundError);
        }
      }, 3000);
    }
    
  } catch (error) {
    console.error('Refund example error:', error);
  }
}

/**
 * Run all examples
 */
async function runAllExamples() {
  console.log('🚀 Payment System Examples');
  console.log('===========================');
  
  // Note: These examples require proper environment configuration
  // Uncomment the examples you want to test:
  
  // await exampleMercadoPago();
  // await exampleMockProvider();
  // await exampleOrderPayment();
  // await exampleProviderSwitching();
  // await exampleHealthChecks();
  // await exampleRefundProcessing();
  
  console.log('\n✅ Examples completed!');
  console.log('\nTo run these examples:');
  console.log('1. Set up your environment variables (.env file)');
  console.log('2. Uncomment the example functions you want to test');
  console.log('3. Run: npx tsx src/examples/payment-usage-example.ts');
}

// Export for use in other files
export {
  exampleMercadoPago,
  exampleMockProvider,
  exampleOrderPayment,
  exampleProviderSwitching,
  exampleHealthChecks,
  exampleRefundProcessing,
  runAllExamples
};

// Run examples if this file is executed directly
if (require.main === module) {
  runAllExamples().catch(console.error);
}
