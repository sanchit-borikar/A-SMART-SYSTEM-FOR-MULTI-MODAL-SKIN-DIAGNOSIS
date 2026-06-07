/**
 * Simple Database Setup Script
 * Creates storage bucket and verifies setup
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupDatabase() {
  console.log('🚀 Setting up Supabase database...\n');

  try {
    // 1. Create storage bucket
    console.log('📦 Creating storage bucket...');
    const { data: bucket, error: bucketError } = await supabase
      .storage
      .createBucket('skin-images', {
        public: false,
        fileSizeLimit: 10485760, // 10MB
        allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png']
      });

    if (bucketError && !bucketError.message.includes('already exists')) {
      console.error('❌ Bucket creation failed:', bucketError.message);
    } else {
      console.log('✅ Storage bucket "skin-images" ready');
    }

    // 2. Check if tables exist
    console.log('\n🔍 Checking database tables...');
    
    const { data: assessments, error: assessError } = await supabase
      .from('assessments')
      .select('id')
      .limit(1);
    
    if (assessError) {
      console.log('⚠️  Tables not found. Please run the SQL script manually:');
      console.log('   1. Go to https://supabase.com/dashboard/project/tgwbghkdkwxxtsrpdkmf');
      console.log('   2. Click "SQL Editor" → "New Query"');
      console.log('   3. Copy and paste content from: supabase/quick-setup.sql');
      console.log('   4. Click "Run"');
      console.log('\n   Or tables might not have proper permissions.');
    } else {
      console.log('✅ Database tables exist and are accessible');
    }

    // 3. List buckets
    console.log('\n📂 Available storage buckets:');
    const { data: buckets } = await supabase.storage.listBuckets();
    buckets?.forEach(b => console.log(`   - ${b.id} (${b.public ? 'public' : 'private'})`));

    console.log('\n🎉 Setup complete!\n');
    
  } catch (error) {
    console.error('❌ Setup error:', error.message);
  }
}

setupDatabase();
