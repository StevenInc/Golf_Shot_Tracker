-- Allow authenticated users to update tickets (e.g. to close them)
CREATE POLICY "Enable update for authenticated users" ON public.help_tickets
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);
