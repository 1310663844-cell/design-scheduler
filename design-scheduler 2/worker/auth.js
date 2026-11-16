// Roles are trusted only when returned by Netlify Identity's server verifier.
// Never read user_metadata, request headers or query parameters for authorization.
export function isScheduleOwner(user) {
 return !!user?.id && Array.isArray(user.roles) && user.roles.includes('scheduler_owner');
}
