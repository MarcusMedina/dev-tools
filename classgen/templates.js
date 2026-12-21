// Types are written the C# way; the Java generator translates them.
export const templates = {
  person: { className: 'Person', properties: 'string FirstName\nstring LastName\nDateOnly BirthDate\nstring Email', methods: 'string FullName()', compareBy: 'LastName' },
  customer: { className: 'Customer', properties: 'string CustomerNumber\nstring Name\nstring Email\nstring Phone\nbool IsActive', methods: 'void Deactivate()', compareBy: 'Name' },
  address: { className: 'Address', properties: 'string Street\nstring PostalCode\nstring City\nstring Country', methods: '', compareBy: 'City' },
  car: { className: 'CarModel', properties: 'string Make\nstring Model\nint Year\nstring FuelType\ndecimal Price', methods: 'string DisplayName()', compareBy: 'Year' },
  document: { className: 'Document', properties: 'string Title\nstring Author\nDateTime Created\nstring Content\nList<string> Tags', methods: 'void Save()', compareBy: 'Created' },
  product: { className: 'Product', properties: 'string Sku\nstring Name\ndecimal Price\nint Stock', methods: 'bool IsAvailable()', compareBy: 'Name' },
  order: { className: 'Order', properties: 'string OrderNumber\nDateTime OrderDate\nstring CustomerEmail\nList<string> Items\ndecimal Total', methods: 'void AddItem(string item)', compareBy: 'OrderDate' },
  invoice: { className: 'Invoice', properties: 'string InvoiceNumber\nDateOnly DueDate\ndecimal Amount\nbool IsPaid', methods: 'void MarkPaid()', compareBy: 'DueDate' },
  book: { className: 'Book', properties: 'string Title\nstring Author\nstring Isbn\nint Pages', methods: '', compareBy: 'Title' },
  student: { className: 'Student', properties: 'string Name\nstring Email\nList<string> Courses', methods: 'void Enroll(string course)', compareBy: 'Name' }
};
