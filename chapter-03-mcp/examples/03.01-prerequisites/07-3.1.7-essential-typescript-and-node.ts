// basic types and interfaces
interface Customer { id: number; name: string; plan?: 'free' | 'pro' }

// asynchronous functions
async function fetchCustomer(id: number): Promise<Customer> {
  const r = await fetch(`https://api.example.com/customers/${id}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as Customer;
}
