/*
# Revoke EXECUTE on handle_new_user from authenticated

The trigger function `handle_new_user()` is SECURITY DEFINER and should only be
invoked by the `on_auth_user_created` trigger on `auth.users` — never by any
client via the Data API / RPC. Revoke EXECUTE from `authenticated` so signed-in
users cannot call it directly via /rest/v1/rpc/handle_new_user.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;
