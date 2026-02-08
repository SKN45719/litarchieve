/**
 * Authentication Service
 * Manages user sessions and permissions.
 */
const Auth = {
    USER_KEY: 'ila_current_user',

    // Permission definitions
    PERMISSIONS: {
        'admin': ['view', 'read', 'upload', 'edit_all', 'delete_all', 'manage_authors', 'manage_users', 'settings'],
        'writer': ['view', 'read', 'upload', 'edit_own', 'delete_own', 'manage_authors'],
        'reader': ['view', 'read']
    },

    getCurrentUser() {
        const userStr = sessionStorage.getItem(this.USER_KEY);
        return userStr ? JSON.parse(userStr) : null;
    },

    login(username, password) {
        const users = Storage.getUsers();
        const user = users.find(u => u.username === username && u.password === password);

        if (user) {
            // Store minimal info in session
            const sessionUser = {
                id: user.id,
                username: user.username,
                role: user.role,
                name: user.name,
                provider: user.provider || 'local'
            };
            sessionStorage.setItem(this.USER_KEY, JSON.stringify(sessionUser));
            return { success: true, user: sessionUser };
        }
        return { success: false, message: 'Invalid credentials' };
    },

    register(user) {
        // user object: { name, username, password, role }
        const newUser = {
            id: crypto.randomUUID(),
            ...user
        };

        // Default provider
        newUser.provider = 'local';

        if (Storage.saveUser(newUser)) {
            return { success: true };
        } else {
            return { success: false, message: 'Username already taken' };
        }
    },

    mockGoogleLogin() {
        // Simulate an API delay
        return new Promise((resolve) => {
            setTimeout(() => {
                const googleUser = {
                    name: 'Google User',
                    username: 'google_user',
                    role: 'writer', // Default to Writer
                    provider: 'google'
                };

                // Check if this user exists, if not, register them silently
                const users = Storage.getUsers();
                let existing = users.find(u => u.provider === 'google');

                if (!existing) {
                    existing = {
                        id: 'google_' + crypto.randomUUID(),
                        password: 'oauth_token_placeholder',
                        ...googleUser
                    };
                    Storage.saveUser(existing);
                }

                // Login
                const sessionUser = {
                    id: existing.id,
                    username: existing.username,
                    role: existing.role,
                    name: existing.name,
                    provider: 'google'
                };
                sessionStorage.setItem(this.USER_KEY, JSON.stringify(sessionUser));

                resolve({ success: true, user: sessionUser });
            }, 1000); // 1-second delay
        });
    },

    logout() {
        sessionStorage.removeItem(this.USER_KEY);
        window.location.reload();
    },

    isLoggedIn() {
        return !!sessionStorage.getItem(this.USER_KEY);
    },

    hasPermission(action) {
        const user = this.getCurrentUser();
        if (!user) return false;

        const rolePermissions = this.PERMISSIONS[user.role] || [];
        if (user.role === 'admin') return true;

        return rolePermissions.includes(action);
    },

    // Check if user can modify a specific resource (e.g. Work)
    canModify(work) {
        const user = this.getCurrentUser();
        if (!user) return false;
        if (user.role === 'admin') return true;
        if (user.role === 'reader') return false;

        // Writer can modify own works
        if (user.role === 'writer') {
            if (work.ownerId === user.id) return true;
            return false;
        }
        return false;
    }
};
