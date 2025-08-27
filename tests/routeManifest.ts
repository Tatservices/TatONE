// Route manifest - defines expected routes and page content  
export const routes = [
  { path: "/",                 testid: "nav-dashboard",        expectText: /Dashboard|Workflow Progress/i },
  { path: "/enquiries",        testid: "nav-client-enquiries", expectText: /Client Enquiries/i },
  { path: "/partners",         testid: "nav-service-partners", expectText: /Service Partners/i },
  { path: "/clients",          testid: "nav-active-clients",   expectText: /Active Clients/i },
  { path: "/billing",          testid: "nav-client-billing",   expectText: /Client Billing/i },
  { path: "/vendor-billing",   testid: "nav-vendor-billing",   expectText: /Vendor Billing/i },
  { path: "/service-tickets",  testid: "nav-service-tickets",  expectText: /Service Tickets|SLA/i },
  { path: "/car-rentals",      testid: "nav-tatgo-services",   expectText: /Car Rentals|TatGO/i },
  { path: "/analytics",        testid: "nav-analytics",        expectText: /Analytics/i },
  { path: "/six-sigma",        testid: "nav-six-sigma",        expectText: /Six Sigma/i },
  { path: "/admin",            testid: "nav-admin",            expectText: /Admin/i }
];