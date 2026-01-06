import mongoose from 'mongoose';
import { config } from './config/env';
import { User } from './models/User.model';
import { VendorProfile } from './models/VendorProfile.model';
import { Service } from './models/Service.model';

// Sample data
const sampleUsers = [
    { phone: '9876543210', role: 'vendor', name: 'Royal Photography' },
    { phone: '9876543211', role: 'vendor', name: 'Delicious Catering Co.' },
    { phone: '9876543212', role: 'vendor', name: 'Dream Decorations' },
    { phone: '9876543213', role: 'vendor', name: 'Grand Venues' },
    { phone: '9876543214', role: 'vendor', name: 'DJ Beats' },
];

const sampleVendors = [
    {
        businessName: 'Royal Photography',
        description: 'Professional wedding and event photography with 10+ years of experience',
        category: 'photography',
        city: 'Mumbai',
        state: 'Maharashtra',
        rating: 4.8,
        totalBookings: 150,
    },
    {
        businessName: 'Delicious Catering Co.',
        description: 'Premium catering services for all types of events. Multi-cuisine options available.',
        category: 'catering',
        city: 'Delhi',
        state: 'Delhi',
        rating: 4.6,
        totalBookings: 200,
    },
    {
        businessName: 'Dream Decorations',
        description: 'Creative event decoration and stage setup for weddings and corporate events',
        category: 'decoration',
        city: 'Bangalore',
        state: 'Karnataka',
        rating: 4.7,
        totalBookings: 120,
    },
    {
        businessName: 'Grand Venues',
        description: 'Luxury banquet halls and outdoor venues for memorable celebrations',
        category: 'venue',
        city: 'Mumbai',
        state: 'Maharashtra',
        rating: 4.9,
        totalBookings: 180,
    },
    {
        businessName: 'DJ Beats',
        description: 'Professional DJ services with latest sound equipment and music library',
        category: 'music',
        city: 'Pune',
        state: 'Maharashtra',
        rating: 4.5,
        totalBookings: 95,
    },
];

const sampleServices = [
    {
        name: 'Wedding Photography Package',
        description: 'Complete wedding photography coverage with pre-wedding shoot, candid photos, and album',
        category: 'photography',
        basePrice: 50000,
        city: 'Mumbai',
        images: [
            'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=500',
            'https://images.unsplash.com/photo-1519741497674-611481863552?w=500',
        ],
        capacity: 500,
        rating: 4.8,
        reviewCount: 45,
        isActive: true,
    },
    {
        name: 'Birthday Party Photography',
        description: 'Fun and creative birthday party photography for all ages',
        category: 'photography',
        basePrice: 15000,
        city: 'Mumbai',
        images: ['https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=500'],
        capacity: 100,
        rating: 4.7,
        reviewCount: 28,
        isActive: true,
    },
    {
        name: 'Multi-Cuisine Buffet Catering',
        description: 'Delicious buffet with Indian, Chinese, and Continental cuisines. Serves 100-500 people.',
        category: 'catering',
        basePrice: 80000,
        city: 'Delhi',
        images: [
            'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500',
            'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=500',
        ],
        capacity: 500,
        rating: 4.6,
        reviewCount: 67,
        isActive: true,
    },
    {
        name: 'Wedding Stage Decoration',
        description: 'Elegant floral and themed stage decoration for wedding ceremonies',
        category: 'decoration',
        basePrice: 75000,
        city: 'Bangalore',
        images: [
            'https://images.unsplash.com/photo-1519167758481-83f29da8c22f?w=500',
            'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=500',
        ],
        capacity: 300,
        rating: 4.7,
        reviewCount: 52,
        isActive: true,
    },
    {
        name: 'Garden Venue for Outdoor Events',
        description: 'Beautiful garden venue with lighting and seating arrangements. Perfect for outdoor weddings.',
        category: 'venue',
        basePrice: 120000,
        city: 'Mumbai',
        images: [
            'https://images.unsplash.com/photo-1519167758481-83f29da8c22f?w=500',
            'https://images.unsplash.com/photo-1478146896981-b80fe463b330?w=500',
        ],
        capacity: 500,
        rating: 4.9,
        reviewCount: 89,
        isActive: true,
    },
    {
        name: 'AC Banquet Hall',
        description: 'Premium air-conditioned banquet hall with in-house catering options',
        category: 'venue',
        basePrice: 150000,
        city: 'Mumbai',
        images: ['https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=500'],
        capacity: 800,
        rating: 4.8,
        reviewCount: 73,
        isActive: true,
    },
    {
        name: 'DJ + Sound System Package',
        description: 'Professional DJ with premium sound system and lighting for parties and weddings',
        category: 'music',
        basePrice: 35000,
        city: 'Pune',
        images: ['https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500'],
        capacity: 300,
        rating: 4.5,
        reviewCount: 34,
        isActive: true,
    },
    {
        name: 'Live Band Performance',
        description: '5-piece live band for weddings and corporate events. Versatile music genres.',
        category: 'music',
        basePrice: 55000,
        city: 'Pune',
        images: ['https://images.unsplash.com/photo-1511735111819-9a3f7709049c?w=500'],
        capacity: 500,
        rating: 4.6,
        reviewCount: 41,
        isActive: true,
    },
];

async function seedDatabase() {
    try {
        console.log('🌱 Starting database seeding...');

        // Connect to MongoDB
        await mongoose.connect(config.mongoUri);
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({ role: 'vendor' });
        await VendorProfile.deleteMany({});
        await Service.deleteMany({});
        console.log('🗑️  Cleared existing data');

        // Create vendor users
        const createdUsers = await User.insertMany(sampleUsers);
        console.log(`✅ Created ${createdUsers.length} vendor users`);

        // Create vendor profiles
        const vendorProfiles = sampleVendors.map((vendor, index) => ({
            ...vendor,
            userId: createdUsers[index]._id,
            address: {
                street: '123 Business Street',
                city: vendor.city,
                state: vendor.state,
                pincode: '400001',
            },
            contactEmail: `${vendor.businessName.toLowerCase().replace(/\s+/g, '')}@example.com`,
            contactPhone: sampleUsers[index].phone,
            bankDetails: {
                bankName: 'State Bank of India',
                accountNumber: `1234567890${index}`,
                ifscCode: 'SBIN0001234',
                accountHolderName: vendor.businessName,
            },
            gstin: `27AABCU${9302 + index}R1ZX`,
            kycStatus: 'approved',
            isActive: true,
        }));

        const createdVendors = await VendorProfile.insertMany(vendorProfiles);
        console.log(`✅ Created ${createdVendors.length} vendor profiles`);

        // Create services and link to vendors
        const services = sampleServices.map((service, index) => {
            // Map service to appropriate vendor
            const vendorIndex = createdVendors.findIndex(v => v.category === service.category);
            return {
                ...service,
                vendorId: createdVendors[vendorIndex]._id,
            };
        });

        const createdServices = await Service.insertMany(services);
        console.log(`✅ Created ${createdServices.length} services`);

        console.log('\n🎉 Database seeding completed successfully!');
        console.log('\n📊 Summary:');
        console.log(`   - ${createdUsers.length} vendors`);
        console.log(`   - ${createdServices.length} services`);
        console.log(`   - Categories: ${[...new Set(createdServices.map(s => s.category))].join(', ')}`);
        console.log(`   - Cities: ${[...new Set(createdServices.map(s => s.city))].join(', ')}`);

        await mongoose.disconnect();
        console.log('\n✅ Disconnected from MongoDB');
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
}

// Run the seed function
seedDatabase();
