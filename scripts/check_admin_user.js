import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://xxxdkvijtuemaudufggs.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'YOUR_SERVICE_KEY'

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkAdmins() {
    console.log('Fetching all admins...\n')

    // Fetch all admins
    const { data: admins, error: adminsError } = await supabase
        .from('user_profile')
        .select('id, email, isadmin, first_name, last_name')
        .eq('isadmin', true)

    if (adminsError) {
        console.error('Error fetching admins:', adminsError)
        return
    }

    console.log(`Found ${admins?.length || 0} admins:\n`)
    admins?.forEach((admin, index) => {
        console.log(`${index + 1}. ID: ${admin.id}`)
        console.log(`   Name: ${admin.first_name} ${admin.last_name}`)
        console.log(`   Email: ${admin.email || 'NO EMAIL'}`)
        console.log(`   isadmin: ${admin.isadmin}`)
        console.log('')
    })

    // Check specific user
    console.log('\nChecking specific user: aec9b23f-d6d4-471e-80af-bf2f8302f06d\n')
    const { data: specificUser, error: userError } = await supabase
        .from('user_profile')
        .select('*')
        .eq('id', 'aec9b23f-d6d4-471e-80af-bf2f8302f06d')
        .single()

    if (userError) {
        console.error('Error fetching specific user:', userError)
        return
    }

    console.log('Specific User Profile:', specificUser)
}

checkAdmins()
