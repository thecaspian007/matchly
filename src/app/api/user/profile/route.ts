import { NextRequest } from 'next/server';
import { getAuthUser, unauthorizedResponse } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
    const user = await getAuthUser(request);
    if (!user) return unauthorizedResponse();

    try {
        const supabase = getServiceSupabase();
        const { data, error } = await supabase
            .from('users')
            .select('id, name, email, avatar_url, timezone, current_streak, last_prediction_date')
            .eq('id', user.userId)
            .single();

        if (error) throw error;

        return Response.json({ user: data });
    } catch (err) {
        return Response.json({ error: 'Failed to fetch profile' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    const user = await getAuthUser(request);
    if (!user) return unauthorizedResponse();

    try {
        const body = await request.json();
        const { timezone, avatar_url } = body;

        const updates: Record<string, string> = {};
        if (timezone !== undefined) updates.timezone = timezone;
        if (avatar_url !== undefined) updates.avatar_url = avatar_url;

        if (Object.keys(updates).length === 0) {
            return Response.json({ message: 'No updates provided' });
        }

        const supabase = getServiceSupabase();
        const { error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', user.userId);

        if (error) {
            throw error;
        }

        return Response.json({ success: true, updates });
    } catch (err) {
        console.error('Error updating user profile:', err);
        return Response.json(
            { error: 'Failed to update profile' },
            { status: 500 }
        );
    }
}
