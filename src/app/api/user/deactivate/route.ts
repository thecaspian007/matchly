import { NextRequest } from 'next/server';
import { getAuthUser, unauthorizedResponse } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';

export async function DELETE(request: NextRequest) {
    const user = await getAuthUser(request);
    if (!user) return unauthorizedResponse();

    try {
        const supabase = getServiceSupabase();

        // 1. Delete predictions (and scores because of CASCADE in a proper DB, but let's delete explicitly if needed)
        // With Supabase, if we delete the user, and fkeys are ON DELETE CASCADE, it happens automatically.
        // But to be safe, let's delete predictions first:
        await supabase.from('predictions').delete().eq('user_id', user.userId);

        // 2. Delete the user
        const { error } = await supabase.from('users').delete().eq('id', user.userId);

        if (error) {
            throw error;
        }

        return Response.json({ success: true, message: 'Account deactivated and history cleared.' });
    } catch (err) {
        console.error('Error deactivating user:', err);
        return Response.json(
            { error: 'Failed to deactivate account' },
            { status: 500 }
        );
    }
}
