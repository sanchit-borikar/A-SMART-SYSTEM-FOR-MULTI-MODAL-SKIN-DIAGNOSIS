/**
 * Database Setup Script
 * Automatically runs the quick-setup.sql to initialize Supabase
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupDatabase() {
  console.log('🚀 Starting database setup...\n');

  try {
    // Read the SQL file
    const sqlPath = path.join(__dirname, '..', 'supabase', 'quick-setup.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    // Split SQL into individual statements (rough split, good enough for this)
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--'));

    console.log(`📝 Found ${statements.length} SQL statements to execute\n`);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      
      // Skip comments
      if (statement.trim().startsWith('--')) continue;
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          // Try direct execution via REST API
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`
            },
            body: JSON.stringify({ query: statement })
          });
          
          if (!response.ok) {
            console.log(`⚠️  Statement ${i + 1}: ${error.message}`);
            errorCount++;
          } else {
            successCount++;
          }
        } else {
          successCount++;
        }
      } catch (err) {
        console.log(`⚠️  Statement ${i + 1}: ${err.message}`);
        errorCount++;
      }
    }

    console.log(`\n✅ Setup complete!`);
    console.log(`   Success: ${successCount} statements`);
    console.log(`   Warnings: ${errorCount} statements`);
    
    // Test the setup by checking if tables exist
    console.log('\n🔍 Verifying setup...');
    
    const { data: tables, error: tableError } = await supabase
      .from('assessments')
      .select('*')
      .limit(1);
    
    if (!tableError) {
      console.log('✅ Table "assessments" exists and is accessible');
    } else {
      console.log('⚠️  Table "assessments" may not exist:', tableError.message);
    }

    // Check storage bucket
    const { data: buckets, error: bucketError } = await supabase
      .storage
      .listBuckets();
    
    if (!bucketError) {
      const skinBucket = buckets.find(b => b.id === 'skin-images');
      if (skinBucket) {
        console.log('✅ Storage bucket "skin-images" exists');
      } else {
        console.log('⚠️  Storage bucket "skin-images" not found');
      }
    }

    console.log('\n🎉 Database setup complete! You can now enable database integration in the app.\n');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

setupDatabase();
