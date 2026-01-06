// Test the EventHub Backend API
const testAPI = async () => {
    const BASE_URL = 'http://localhost:5000/api';

    console.log('🧪 Testing EventHub Backend API\n');
    console.log('='.repeat(50));

    try {
        // Test 1: Health Check
        console.log('\n✅ Test 1: Health Check');
        const healthResponse = await fetch(`${BASE_URL}/health`);
        const healthData = await healthResponse.json();
        console.log('Response:', JSON.stringify(healthData, null, 2));

        // Test 2: Send OTP
        console.log('\n✅ Test 2: Send OTP');
        const phone = '9876543210';
        const otpResponse = await fetch(`${BASE_URL}/auth/otp-send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone })
        });
        const otpData = await otpResponse.json();
        console.log('Response:', JSON.stringify(otpData, null, 2));
        console.log('\n📱 Check the server console for the OTP!');

        // Prompt for OTP
        console.log('\nℹ️  To complete the test:');
        console.log('1. Check the server terminal for the OTP (6 digits)');
        console.log('2. Replace OTP_HERE in the code below');
        console.log('3. Uncomment and run the verification test\n');

        // Test 3: Verify OTP (commented - user needs to enter OTP)
        /*
        const otp = 'OTP_HERE'; // Replace with actual OTP from console
        const verifyResponse = await fetch(`${BASE_URL}/auth/otp-verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, otp, role: 'customer' })
        });
        const verifyData = await verifyResponse.json();
        console.log('\n✅ Test 3: Verify OTP');
        console.log('Response:', JSON.stringify(verifyData, null, 2));
        
        if (verifyData.success) {
          const accessToken = verifyData.data.accessToken;
          
          // Test 4: Get Current User
          console.log('\n✅ Test 4: Get Current User (Protected Route)');
          const meResponse = await fetch(`${BASE_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${accessToken}` }
          });
          const meData = await meResponse.json();
          console.log('Response:', JSON.stringify(meData, null, 2));
        }
        */

        console.log('\n' + '='.repeat(50));
        console.log('✅ Phase 1 tests completed!\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
};

// Run tests
testAPI();
