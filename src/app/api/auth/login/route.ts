import { NextRequest } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { signToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { email, password } = body;

        if (!email || !password) {
            return Response.json(
                { error: 'Email and password are required' },
                { status: 400 }
            );
        }

        const supabase = getServiceSupabase();

        // Find user
        const { data: user, error } = await supabase
            .from('users')
            .select('id, name, email, age, password_hash, created_at')
            .eq('email', email.toLowerCase().trim())
            .single();

        if (error || !user) {
            return Response.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            );
        }

        // Verify password
        const bcrypt = await import('bcryptjs');
        const isValid = await bcrypt.compare(password, user.password_hash);

        if (!isValid) {
            return Response.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            );
        }

        // Generate JWT token
        const token = await signToken({
            userId: user.id,
            email: user.email,
            name: user.name,
        });

        return Response.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                age: user.age,
            },
            token,
        });
    } catch (err) {
        console.error('Login error:', err);
        return Response.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
