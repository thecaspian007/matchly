import { NextRequest } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { signToken } from '@/lib/auth';

// Use dynamic import for bcryptjs to handle edge runtime
async function hashPassword(password: string): Promise<string> {
    const bcrypt = await import('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, email, age, password } = body;

        // Validation
        if (!name || !email || !age || !password) {
            return Response.json(
                { error: 'Name, email, age, and password are required' },
                { status: 400 }
            );
        }

        if (typeof age !== 'number' || age < 1 || age > 120) {
            return Response.json(
                { error: 'Age must be between 1 and 120' },
                { status: 400 }
            );
        }

        if (password.length < 6) {
            return Response.json(
                { error: 'Password must be at least 6 characters' },
                { status: 400 }
            );
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return Response.json({ error: 'Invalid email format' }, { status: 400 });
        }

        const supabase = getServiceSupabase();

        // Check if user already exists
        const { data: existing } = await supabase
            .from('users')
            .select('id')
            .eq('email', email.toLowerCase())
            .single();

        if (existing) {
            return Response.json(
                { error: 'An account with this email already exists' },
                { status: 409 }
            );
        }

        // Hash password and create user
        const passwordHash = await hashPassword(password);

        const { data: user, error } = await supabase
            .from('users')
            .insert({
                name: name.trim(),
                email: email.toLowerCase().trim(),
                age,
                password_hash: passwordHash,
            })
            .select('id, name, email, age, created_at')
            .single();

        if (error) {
            console.error('Registration error:', error);
            return Response.json(
                { error: 'Failed to create account' },
                { status: 500 }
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
        console.error('Registration error:', err);
        return Response.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
