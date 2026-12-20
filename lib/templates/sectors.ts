import type {
  BusinessCategory,
  ConstitutionType,
  ProposalNature,
  NarrativeChapter,
  ProjectReportData,
} from '../types';

export interface SectorFieldDefinition {
  key: string;
  label: string;
  placeholder: string;
}

export interface SectorTemplate {
  category: BusinessCategory;
  label: string;
  shortLabel: string;
  summary: string;
  itemModuleTitle: string;
  itemNameLabel: string;
  unitPlaceholder: string;
  capacityLabel: string;
  utilisationLabel: string;
  sellingPriceLabel: string;
  directCostLabel: string;
  secondaryLabel?: string;
  revenueFormulaDescription: string;
  customFields: SectorFieldDefinition[];
  standardIntroParagraph: string;
  standardTechnicalParagraph: string;
  standardMarketParagraph: string;
  suggestedMilestones: string[];
  defaultExpensePresets: Array<{
    key: string;
    label: string;
    group: 'DIRECT' | 'EMPLOYEE' | 'OPERATING';
    method: 'PERCENT_OF_REVENUE' | 'FIXED_AMOUNT' | 'GROWTH_RATE' | 'PER_UNIT';
  }>;
}

export const CONSTITUTION_LABELS: Record<ConstitutionType, string> = {
  PROPRIETORSHIP: 'Proprietorship',
  PARTNERSHIP: 'Partnership Firm',
  LLP: 'Limited Liability Partnership (LLP)',
  PRIVATE_LIMITED: 'Private Limited Company',
  PUBLIC_LIMITED: 'Public Limited Company',
  OPC: 'One Person Company (OPC)',
  HUF: 'Hindu Undivided Family (HUF)',
  SOCIETY: 'Society',
  TRUST: 'Trust',
  OTHER: 'Other',
};

export const PROPOSAL_NATURE_LABELS: Record<ProposalNature, string> = {
  NEW_BUSINESS: 'New Business',
  EXPANSION: 'Expansion of Existing Business',
  MODERNISATION_DIVERSIFICATION: 'Modernisation / Diversification',
  WORKING_CAPITAL: 'Working Capital Requirement',
  TERM_LOAN: 'Term Loan Requirement',
  TERM_LOAN_AND_WC: 'Term Loan and Working Capital Requirement',
};

export const SECTOR_TEMPLATES: Record<BusinessCategory, SectorTemplate> = {
  MANUFACTURING: {
    category: 'MANUFACTURING',
    label: 'Manufacturing',
    shortLabel: 'Manufacturing',
    summary: 'Installed production capacity, capacity utilisation, raw material consumption, machinery and factory overheads.',
    itemModuleTitle: 'Products Manufactured & Installed Capacity',
    itemNameLabel: 'Product Name',
    unitPlaceholder: 'MT / Units / Kg',
    capacityLabel: 'Installed Annual Capacity',
    utilisationLabel: 'Capacity Utilisation (%)',
    sellingPriceLabel: 'Selling Price / Unit (₹)',
    directCostLabel: 'Direct Material Cost / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Installed Annual Capacity × Capacity Utilisation (%) × Selling Price per Unit',
    customFields: [
      { key: 'shiftPattern', label: 'Working Shifts & Days per Year', placeholder: 'e.g., 1 shift / 300 days per year' },
      { key: 'powerRequirement', label: 'Connected Power Load (kVA / HP)', placeholder: 'Enter sanctioned or proposed load' },
      { key: 'waterRequirement', label: 'Water & Effluent Requirement', placeholder: 'Enter daily requirement and treatment setup' },
      { key: 'pollutionApprovals', label: 'Pollution Control / Factory Approvals', placeholder: 'CTE / CTO or Factory Act applicability' },
    ],
    standardIntroParagraph:
      'The enterprise operates in the manufacturing sector, undertaking conversion of raw materials and inputs into finished goods using plant, machinery, and skilled/semi-skilled manpower. [Complete specific product range, end-use applications, and unit specifications here.]',
    standardTechnicalParagraph:
      'Production is planned based on the installed machinery capacity and expected utilisation schedule entered in the Operational Details module. Raw material consumption, power, labour, and factory overheads are linked strictly to user-entered assumptions.',
    standardMarketParagraph:
      '[Enter verified market demand observations, target industrial/retail buyers, geographical distribution, and confirmed orders or enquiries, if any.]',
    suggestedMilestones: [
      'Land / Factory Premises Arrangement',
      'Civil Work & Shed Readiness',
      'Machinery Procurement & Delivery',
      'Installation & Commissioning',
      'Statutory Registrations & Approvals',
      'Manpower Recruitment',
      'Trial Production',
      'Commercial Production Commencement',
    ],
    defaultExpensePresets: [
      { key: 'rawMaterial', label: 'Raw Material Consumption', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'powerFuel', label: 'Power & Fuel', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'directLabour', label: 'Direct Wages & Labour', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'staffSalaries', label: 'Administrative Salaries', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'factoryRent', label: 'Factory / Premises Rent', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'repairs', label: 'Repairs & Maintenance', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
      { key: 'adminExp', label: 'Administrative & Office Expenses', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'sellingExp', label: 'Selling, Freight & Distribution', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  TRADING: {
    category: 'TRADING',
    label: 'Trading',
    shortLabel: 'Trading',
    summary: 'Products traded, purchase cost, gross sales margin, inventory holding cycle, supplier and customer credit periods.',
    itemModuleTitle: 'Traded Product Categories & Sales Volume',
    itemNameLabel: 'Product Category',
    unitPlaceholder: 'Units / Boxes / Tons',
    capacityLabel: 'Expected Annual Sales Qty',
    utilisationLabel: 'Achievement Factor (%)',
    sellingPriceLabel: 'Selling Price / Unit (₹)',
    directCostLabel: 'Purchase Price / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Expected Annual Sales Quantity × Achievement Factor (%) × Selling Price per Unit',
    customFields: [
      { key: 'tradingModel', label: 'Trading Model', placeholder: 'Wholesale / Retail / Distribution / Import-Export' },
      { key: 'keySuppliers', label: 'Key Suppliers / Principals', placeholder: 'Enter authorised distributorships or suppliers' },
      { key: 'storageFacility', label: 'Warehouse / Godown Area', placeholder: 'Enter area in sq. ft. and location' },
      { key: 'distributionFleet', label: 'Distribution Arrangement', placeholder: 'Own delivery vehicles or third-party transporters' },
    ],
    standardIntroParagraph:
      'The enterprise is engaged in wholesale/retail trading and distribution of goods procured from suppliers and sold to commercial or retail customers. [Specify exact product lines, brands dealt with, and business model.]',
    standardTechnicalParagraph:
      'Working capital requirements depend on inventory holding periods, supplier credit terms, and customer receivable cycles entered in the Financial Assumptions section.',
    standardMarketParagraph:
      '[Enter target trade territories, customer segments, competitive landscape, and dealer/buyer network details as applicable.]',
    suggestedMilestones: [
      'Showroom / Godown Arrangement',
      'Interior & Storage Racking',
      'GST & Trade Licence Registration',
      'Supplier Onboarding',
      'Initial Inventory Procurement',
      'Staff Hiring',
      'Commencement of Trading Operations',
    ],
    defaultExpensePresets: [
      { key: 'purchases', label: 'Cost of Goods Traded / Purchases', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'freightInward', label: 'Inward Freight & Handling', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'staffSalaries', label: 'Staff Salaries & Wages', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'rent', label: 'Shop / Warehouse Rent', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'electricity', label: 'Electricity & Utilities', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'adminExp', label: 'Administrative Expenses', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'sellingExp', label: 'Selling, Packing & Distribution', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  SERVICES: {
    category: 'SERVICES',
    label: 'Service Businesses',
    shortLabel: 'Services',
    summary: 'Services offered, expected engagements or customers, average billing, service capacity and employee costs.',
    itemModuleTitle: 'Service Lines & Billing Capacity',
    itemNameLabel: 'Service Category',
    unitPlaceholder: 'Clients / Engagements',
    capacityLabel: 'Annual Service Capacity',
    utilisationLabel: 'Expected Utilisation (%)',
    sellingPriceLabel: 'Average Annual Billing (₹)',
    directCostLabel: 'Direct Delivery Cost / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Annual Service Capacity × Expected Utilisation (%) × Average Billing',
    customFields: [
      { key: 'deliveryModel', label: 'Service Delivery Model', placeholder: 'On-site / Office-based / Retainer / Project-based' },
      { key: 'softwareInfra', label: 'Technology / Software Tools', placeholder: 'List licences, hardware, or platforms used' },
      { key: 'billingCycle', label: 'Billing & Collection Cycle', placeholder: 'Monthly retainer / Milestone / Upon completion' },
    ],
    standardIntroParagraph:
      'The enterprise operates in the service sector, delivering specialised services to individual or institutional clients. [Describe core service offerings and client segments here.]',
    standardTechnicalParagraph:
      'Revenue capacity is governed by skilled personnel availability, billable engagement capacity, and average realisation per client as specified by the user.',
    standardMarketParagraph:
      '[Document target customer profile, repeat client expectations, geographic reach, and market competition based on management inputs.]',
    suggestedMilestones: [
      'Office Premises Arrangement',
      'Fit-out & IT Infrastructure',
      'Registrations & Professional Approvals',
      'Team Recruitment & Onboarding',
      'Client Outreach & Onboarding',
      'Commercial Operations',
    ],
    defaultExpensePresets: [
      { key: 'directServiceCost', label: 'Direct Sub-contractor / Service Cost', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'staffSalaries', label: 'Employee Salaries & Remuneration', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'rent', label: 'Office Rent', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'utilities', label: 'Electricity, Internet & Telecom', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'adminExp', label: 'Administrative & Professional Fees', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'sellingExp', label: 'Business Development & Marketing', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  AGRICULTURE: {
    category: 'AGRICULTURE',
    label: 'Agriculture & Allied Activities',
    shortLabel: 'Agriculture',
    summary: 'Crop or allied activity, land ownership/lease, cultivation area, yield assumptions, selling price and seasonal costs.',
    itemModuleTitle: 'Crops / Allied Activity Yield & Realisation',
    itemNameLabel: 'Crop / Produce',
    unitPlaceholder: 'Quintals / Litres / Kg',
    capacityLabel: 'Expected Total Annual Yield',
    utilisationLabel: 'Realisable Output (%)',
    sellingPriceLabel: 'Expected Selling Price / Unit (₹)',
    directCostLabel: 'Input Cost / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Expected Annual Yield × Realisable Output (%) × Expected Selling Price per Unit',
    customFields: [
      { key: 'landArea', label: 'Cultivation / Farm Area', placeholder: 'Acres / Hectares and survey number' },
      { key: 'irrigationSource', label: 'Irrigation & Water Source', placeholder: 'Borewell / Canal / Drip irrigation' },
      { key: 'cropCycles', label: 'Crop Seasons / Cycles per Year', placeholder: 'Kharif / Rabi / Perennial' },
      { key: 'storageNote', label: 'Storage / Cold Chain Access', placeholder: 'Own storage / Mandi / Processing tie-up' },
    ],
    standardIntroParagraph:
      'The venture undertakes agricultural or allied activities involving cultivation, dairy, poultry, horticulture, or related primary production. [Describe specific activity and land location.]',
    standardTechnicalParagraph:
      'Production estimates depend on land area, seasonal yields, irrigation reliability, and input costs provided by the applicant.',
    standardMarketParagraph:
      '[Specify mandi/APMC access, cooperative or institutional buyers, and prevailing selling channel details.]',
    suggestedMilestones: [
      'Land Preparation / Shed Construction',
      'Irrigation & Fencing Setup',
      'Equipment / Livestock Procurement',
      'Input Procurement (Seeds / Feed)',
      'First Production Cycle',
      'Harvest / Commercial Dispatch',
    ],
    defaultExpensePresets: [
      { key: 'agriInputs', label: 'Seeds, Fertiliser, Feed & Consumables', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'farmLabour', label: 'Farm / Seasonal Labour', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'powerWater', label: 'Electricity, Diesel & Irrigation', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'leaseRent', label: 'Land Lease / Rent (if leased)', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'repairs', label: 'Equipment Repairs & Maintenance', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'transportSell', label: 'Transport & Mandi Expenses', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  CONSTRUCTION: {
    category: 'CONSTRUCTION',
    label: 'Construction & Contracting',
    shortLabel: 'Construction',
    summary: 'Contract nature, expected contract receipts, execution capacity, material/labour/subcontracting and receivable periods.',
    itemModuleTitle: 'Contract Categories & Execution Capacity',
    itemNameLabel: 'Contract Type',
    unitPlaceholder: 'Projects / Sq. Ft.',
    capacityLabel: 'Annual Execution Capacity',
    utilisationLabel: 'Expected Utilisation (%)',
    sellingPriceLabel: 'Average Billing / Unit (₹)',
    directCostLabel: 'Direct Material & Subcontract / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Annual Execution Capacity × Expected Utilisation (%) × Average Billing Rate',
    customFields: [
      { key: 'contractNature', label: 'Nature of Contracts', placeholder: 'Civil / Roads / Electrical / Industrial / Government' },
      { key: 'workInHand', label: 'Confirmed Work Orders in Hand', placeholder: 'Enter total value if any (otherwise NIL)' },
      { key: 'emPanelment', label: 'Class / Registration Details', placeholder: 'PWD / CPWD / Municipal / Private' },
      { key: 'retentionTerms', label: 'Retention Money & BG Terms', placeholder: 'e.g., 5% retention, receivable period' },
    ],
    standardIntroParagraph:
      'The enterprise carries out construction and contracting works including execution of civil, infrastructure, electrical, or allied contracts. [Specify contract types and client categories.]',
    standardTechnicalParagraph:
      'Execution depends on machinery availability, labour deployment, subcontracting capacity, and timely certification of running account (RA) bills.',
    standardMarketParagraph:
      '[Enter details of bidding pipeline, client mix (government/private), and execution history as supplied by management.]',
    suggestedMilestones: [
      'Registrations & Contractor Empanelment',
      'Machinery & Shuttering Procurement',
      'Site Office & Yard Setup',
      'Core Technical Team Hiring',
      'Work Order Mobilisation',
      'Commercial Billing Commencement',
    ],
    defaultExpensePresets: [
      { key: 'materials', label: 'Construction Materials (Cement, Steel, etc.)', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'subcontracting', label: 'Subcontracting Charges', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'siteLabour', label: 'Site Wages & Technical Staff', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'equipmentFuel', label: 'Diesel, Hire Charges & Site Overheads', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
      { key: 'repairs', label: 'Machinery Repairs & Maintenance', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'adminExp', label: 'Office & Administrative Expenses', group: 'OPERATING', method: 'GROWTH_RATE' },
    ],
  },
  TRANSPORT: {
    category: 'TRANSPORT',
    label: 'Transport & Logistics',
    shortLabel: 'Transport',
    summary: 'Number and type of vehicles, acquisition cost, trips/operating capacity, average billing, fuel, driver and maintenance.',
    itemModuleTitle: 'Fleet Capacity, Trips & Freight Billing',
    itemNameLabel: 'Vehicle Type / Route',
    unitPlaceholder: 'Trips / Vehicle-Months',
    capacityLabel: 'Annual Trips / Capacity',
    utilisationLabel: 'Fleet Utilisation (%)',
    sellingPriceLabel: 'Average Billing per Trip (₹)',
    directCostLabel: 'Fuel & Trip Cost per Trip (₹)',
    revenueFormulaDescription: 'Revenue = Annual Trips (All Vehicles) × Fleet Utilisation (%) × Average Billing per Trip',
    customFields: [
      { key: 'fleetCount', label: 'Total Number & Type of Vehicles', placeholder: 'e.g., 4 HCV Trucks / 2 LCV Vans' },
      { key: 'permitDetails', label: 'Permits & Fitness Certificates', placeholder: 'National / State permit status' },
      { key: 'primaryRoutes', label: 'Primary Operating Routes', placeholder: 'Describe key corridors or client routes' },
    ],
    standardIntroParagraph:
      'The enterprise operates in road transport and logistics, providing goods or passenger movement services using owned or leased commercial vehicles. [Specify fleet configuration and service type.]',
    standardTechnicalParagraph:
      'Operating revenue and profitability are driven by vehicle uptime, trip count per month, average freight realisation, fuel consumption, driver costs, tolls, and preventive maintenance.',
    standardMarketParagraph:
      '[Detail industrial clients, logistics aggregators, dedicated contract routes, or spot-market operations.]',
    suggestedMilestones: [
      'Chassis / Vehicle Booking',
      'Body Building (if applicable)',
      'Registration, Permits & Insurance',
      'Driver & Crew Recruitment',
      'GPS / Fleet Tracking Setup',
      'Commencement of Commercial Trips',
    ],
    defaultExpensePresets: [
      { key: 'fuel', label: 'Diesel / Fuel Expenses', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'tolls', label: 'Toll, Permit & Route Expenses', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'driverSalaries', label: 'Driver & Cleaner Salaries / Bhatta', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'tyresMaint', label: 'Tyres, Repairs & Maintenance', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
      { key: 'vehicleIns', label: 'Vehicle Insurance & Road Tax', group: 'OPERATING', method: 'FIXED_AMOUNT' },
      { key: 'adminExp', label: 'Office Rent & Admin Expenses', group: 'OPERATING', method: 'GROWTH_RATE' },
    ],
  },
  HOSPITALITY: {
    category: 'HOSPITALITY',
    label: 'Hospitality & Restaurants',
    shortLabel: 'Hospitality',
    summary: 'Rooms, seats or operating capacity, occupancy/utilisation, average selling price, F&B revenue and operating costs.',
    itemModuleTitle: 'Rooms / Seating Capacity & Occupancy',
    itemNameLabel: 'Revenue Stream (Rooms / F&B / Events)',
    unitPlaceholder: 'Room-Nights / Covers',
    capacityLabel: 'Annual Available Capacity',
    utilisationLabel: 'Expected Occupancy / Util. (%)',
    sellingPriceLabel: 'Average Rate / Ticket Size (₹)',
    directCostLabel: 'F&B / Direct Consumable Cost / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Annual Available Capacity × Occupancy / Utilisation (%) × Average Rate',
    customFields: [
      { key: 'roomSeatCount', label: 'Total Rooms / Dining Seats', placeholder: 'e.g., 20 Rooms / 60-seater restaurant' },
      { key: 'operatingDays', label: 'Operating Days per Year', placeholder: 'e.g., 365 days' },
      { key: 'fssaiLicences', label: 'FSSAI / Fire / Municipal Licences', placeholder: 'Status of mandatory approvals' },
    ],
    standardIntroParagraph:
      'The business operates in the hospitality and food service industry. [Describe accommodation, dining format, banqueting, or catering facilities proposed.]',
    standardTechnicalParagraph:
      'Revenue estimates reflect available room-nights or dining covers multiplied by expected occupancy/utilisation and average realisation entered by the user.',
    standardMarketParagraph:
      '[Describe local footfall, business/leisure travel demand, catchment area, and nearby competing establishments.]',
    suggestedMilestones: [
      'Property Arrangement / Lease',
      'Civil Renovation & Interiors',
      'Kitchen & Room Equipment',
      'FSSAI, Fire & Local Licences',
      'Staff Hiring & Training',
      'Soft Launch & Trial Run',
      'Commercial Opening',
    ],
    defaultExpensePresets: [
      { key: 'fbCost', label: 'Food, Beverage & Kitchen Provisions', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'housekeeping', label: 'Housekeeping & Linen Consumables', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'staffSalaries', label: 'Hospitality Staff & Kitchen Salaries', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'rent', label: 'Property Rent / Lease', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'utilities', label: 'Electricity, Gas & Water', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'repairs', label: 'Repairs & Facility Maintenance', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'marketing', label: 'OTA Commissions & Marketing', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  HEALTHCARE: {
    category: 'HEALTHCARE',
    label: 'Healthcare & Medical Services',
    shortLabel: 'Healthcare',
    summary: 'Beds, consultation slots or diagnostic capacity, utilisation, average billing, consumables and specialist staffing.',
    itemModuleTitle: 'Clinical / Diagnostic Capacity & Realisation',
    itemNameLabel: 'Department / Service Line',
    unitPlaceholder: 'Patients / Tests / Bed-Days',
    capacityLabel: 'Annual Capacity',
    utilisationLabel: 'Expected Utilisation (%)',
    sellingPriceLabel: 'Average Billing / Unit (₹)',
    directCostLabel: 'Consumables / Reagents / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Annual Capacity × Expected Utilisation (%) × Average Billing per Unit',
    customFields: [
      { key: 'bedsOrChairs', label: 'Number of Beds / Units / Equipment', placeholder: 'e.g., 15 beds / 2 diagnostic machines' },
      { key: 'clinicalRegistrations', label: 'Clinical Establishment / Bio-Medical Waste', placeholder: 'Status of regulatory approvals' },
      { key: 'insurancePanels', label: 'TPA / Empanelment Status', placeholder: 'If applicable' },
    ],
    standardIntroParagraph:
      'The entity proposes to operate healthcare / medical / diagnostic services. [Specify speciality, clinical scope, and facility type.]',
    standardTechnicalParagraph:
      'Capacity planning incorporates patient throughput, diagnostic equipment uptime, specialist availability, and medical consumables as defined by the applicant.',
    standardMarketParagraph:
      '[Outline catchment population, referral network, and existing healthcare infrastructure in the project area.]',
    suggestedMilestones: [
      'Premises Selection & Layout',
      'Interior & Clean-area Readiness',
      'Medical Equipment Procurement',
      'Installation & Calibration',
      'Clinical & BMW Approvals',
      'Doctor & Nursing Recruitment',
      'Commencement of Services',
    ],
    defaultExpensePresets: [
      { key: 'consumables', label: 'Medical Consumables / Pharmacy / Reagents', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'doctorFees', label: 'Visiting Doctor / Consultant Fees', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'staffSalaries', label: 'Nursing, Technical & Admin Salaries', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'rent', label: 'Clinic / Hospital Rent', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'power', label: 'Electricity & Backup Power', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'amc', label: 'Equipment AMC & Maintenance', group: 'OPERATING', method: 'FIXED_AMOUNT' },
      { key: 'adminExp', label: 'Administrative & BMW Compliance', group: 'OPERATING', method: 'GROWTH_RATE' },
    ],
  },
  EDUCATION: {
    category: 'EDUCATION',
    label: 'Education & Training',
    shortLabel: 'Education',
    summary: 'Student/batch intake capacity, enrolment ratio, average annual fee, faculty costs and facility expenses.',
    itemModuleTitle: 'Programmes / Batches & Fee Realisation',
    itemNameLabel: 'Course / Programme',
    unitPlaceholder: 'Students / Trainees',
    capacityLabel: 'Annual Intake Capacity',
    utilisationLabel: 'Enrolment / Occupancy (%)',
    sellingPriceLabel: 'Average Annual Fee (₹)',
    directCostLabel: 'Study Material / Assessment / Student (₹)',
    revenueFormulaDescription: 'Revenue = Annual Intake Capacity × Enrolment (%) × Average Annual Fee',
    customFields: [
      { key: 'classrooms', label: 'Classrooms / Labs / Seating Capacity', placeholder: 'e.g., 6 classrooms, 180 seats per shift' },
      { key: 'affiliations', label: 'Affiliations / Accreditations', placeholder: 'Board / University / Skill Council (if any)' },
    ],
    standardIntroParagraph:
      'The institution operates in the education, coaching, or vocational training sector. [Describe target student group, curriculum, and delivery mode.]',
    standardTechnicalParagraph:
      'Operating projections are driven by sanctioned/available seating capacity, expected enrolment percentage, average fee structure, and faculty staffing.',
    standardMarketParagraph:
      '[Detail target demographic, academic demand in the locality, and competing institutions.]',
    suggestedMilestones: [
      'Campus / Centre Premises Lease',
      'Classroom & Lab Fit-out',
      'Furniture, AV & IT Setup',
      'Approvals & Registrations',
      'Faculty Recruitment',
      'Admissions Cycle',
      'Batch Commencement',
    ],
    defaultExpensePresets: [
      { key: 'materials', label: 'Study Material, Books & Exam Costs', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'facultySalaries', label: 'Faculty & Trainer Salaries', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'adminSalaries', label: 'Non-Teaching Staff Salaries', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'rent', label: 'Campus / Centre Rent', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'utilities', label: 'Electricity, Internet & Maintenance', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'marketing', label: 'Admissions Outreach & Advertising', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  REAL_ESTATE: {
    category: 'REAL_ESTATE',
    label: 'Real Estate & Property-Related',
    shortLabel: 'Real Estate',
    summary: 'Saleable or leasable area, occupancy/sales schedule, realisation per sq. ft., construction/maintenance costs.',
    itemModuleTitle: 'Saleable / Leasable Area & Realisation',
    itemNameLabel: 'Unit / Property Segment',
    unitPlaceholder: 'Sq. Ft. / Units',
    capacityLabel: 'Annual Saleable / Leasable Area',
    utilisationLabel: 'Sales / Occupancy (%)',
    sellingPriceLabel: 'Rate per Unit / Sq. Ft. (₹)',
    directCostLabel: 'Development / Maintenance Cost / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Annual Area / Units × Sales or Occupancy (%) × Average Rate',
    customFields: [
      { key: 'propertyType', label: 'Property Nature', placeholder: 'Commercial Lease / Residential Development / Warehousing' },
      { key: 'reraNote', label: 'RERA / Municipal Approval Status', placeholder: 'Applicable registration numbers or status' },
      { key: 'totalArea', label: 'Total Land & Built-up Area', placeholder: 'Enter plot size and proposed FSI' },
    ],
    standardIntroParagraph:
      'The enterprise is engaged in property development, leasing, warehousing, or allied real estate operations. [Specify project nature and location.]',
    standardTechnicalParagraph:
      'Projections reflect area-based revenue schedules, phasing of sales/occupancy, and direct development or property upkeep costs entered by management.',
    standardMarketParagraph:
      '[Describe micro-market characteristics, connectivity, tenant/buyer profile, and comparable pricing notes.]',
    suggestedMilestones: [
      'Land Acquisition / Title Due Diligence',
      'Architectural Plans & Municipal Sanctions',
      'RERA Registration (if applicable)',
      'Substructure & Civil Construction',
      'MEP & Finishing Works',
      'Occupancy / Completion Certificate',
      'Handover / Leasing Commencement',
    ],
    defaultExpensePresets: [
      { key: 'construction', label: 'Development / Construction / Upkeep Cost', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'staffSalaries', label: 'Project & Facility Staff Salaries', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'propertyTax', label: 'Property Tax & Insurance', group: 'OPERATING', method: 'FIXED_AMOUNT' },
      { key: 'adminExp', label: 'Legal, Professional & Admin Expenses', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'brokerage', label: 'Brokerage & Marketing Expenses', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
  OTHER: {
    category: 'OTHER',
    label: 'Other Businesses',
    shortLabel: 'Other',
    summary: 'Configurable business description with manual or formula-driven revenue and expense assumptions.',
    itemModuleTitle: 'Configurable Revenue Streams',
    itemNameLabel: 'Revenue Item / Activity',
    unitPlaceholder: 'Units / Contracts',
    capacityLabel: 'Annual Capacity / Volume',
    utilisationLabel: 'Expected Utilisation (%)',
    sellingPriceLabel: 'Average Rate / Unit (₹)',
    directCostLabel: 'Direct Cost / Unit (₹)',
    revenueFormulaDescription: 'Revenue = Annual Volume × Expected Utilisation (%) × Average Rate per Unit',
    customFields: [
      { key: 'activityDescription', label: 'Specific Business Model Description', placeholder: 'Describe operations clearly' },
      { key: 'keyLicenses', label: 'Key Licences / Registrations Required', placeholder: 'Enter applicable licences' },
    ],
    standardIntroParagraph:
      'The enterprise proposes to operate in the business activity described by management. [Enter complete activity details, operating model, and background.]',
    standardTechnicalParagraph:
      'All revenue, direct cost, and operating expense figures are computed directly from the custom assumptions entered in the Financial Assumptions section.',
    standardMarketParagraph:
      '[Enter target customer profile, geographical reach, and competition notes based on applicant knowledge.]',
    suggestedMilestones: [
      'Premises / Site Arrangement',
      'Equipment & Infrastructure Setup',
      'Registrations & Statutory Approvals',
      'Staffing',
      'Trial Run',
      'Commercial Operations',
    ],
    defaultExpensePresets: [
      { key: 'directCost', label: 'Direct Costs / Cost of Sales', group: 'DIRECT', method: 'PERCENT_OF_REVENUE' },
      { key: 'staffSalaries', label: 'Salaries & Employee Expenses', group: 'EMPLOYEE', method: 'GROWTH_RATE' },
      { key: 'rent', label: 'Rent & Premises Cost', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'utilities', label: 'Utilities & Power', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'adminExp', label: 'Administrative Expenses', group: 'OPERATING', method: 'GROWTH_RATE' },
      { key: 'sellingExp', label: 'Selling & Distribution Expenses', group: 'OPERATING', method: 'PERCENT_OF_REVENUE' },
    ],
  },
};

export const ALL_BUSINESS_CATEGORIES = Object.values(SECTOR_TEMPLATES);

export function isExistingBusinessProposal(natures: ProposalNature[]): boolean {
  if (natures.includes('NEW_BUSINESS') && natures.length === 1) return false;
  return natures.some((n) =>
    ['EXPANSION', 'MODERNISATION_DIVERSIFICATION', 'WORKING_CAPITAL', 'TERM_LOAN', 'TERM_LOAN_AND_WC'].includes(n)
  ) && !natures.includes('NEW_BUSINESS');
}

export function createDefaultNarrativeChapters(category: BusinessCategory, isExisting: boolean): NarrativeChapter[] {
  const tpl = SECTOR_TEMPLATES[category];
  const chapters: Array<{ key: string; title: string; content: string; isOptional: boolean; included: boolean }> = [
    {
      key: 'executive_summary',
      title: 'Executive Summary',
      content:
        'This Project Report presents the business background, promoter profile, proposed project scope, capital outlay, means of finance, and rule-based financial projections prepared from information and assumptions supplied by the applicant. All projected figures are estimates and are not audited or bank-approved.',
      isOptional: false,
      included: true,
    },
    {
      key: 'introduction',
      title: 'Introduction to the Business',
      content: tpl.standardIntroParagraph,
      isOptional: false,
      included: true,
    },
    {
      key: 'promoter_background',
      title: 'Promoter Background',
      content:
        'Details of promoters, partners, or directors—including qualifications, relevant experience, capital contribution, and ownership percentage—are summarised from the Promoter Information schedule.',
      isOptional: false,
      included: true,
    },
    {
      key: 'existing_business_history',
      title: 'Existing Business History',
      content: isExisting
        ? '[Summarise past operational track record, existing products/services, established customer relationships, and rationale for seeking additional credit facilities.]'
        : 'Not applicable — this report pertains to a proposed new venture.',
      isOptional: true,
      included: isExisting,
    },
    {
      key: 'proposed_project',
      title: 'Nature of Proposed Project',
      content:
        '[State clearly the objective of the proposed project, capital assets to be acquired or constructed, working capital requirement, and expected date of commercial operations.]',
      isOptional: false,
      included: true,
    },
    {
      key: 'products_services',
      title: 'Products and Services',
      content: '[Describe key products manufactured/traded or services offered, specifications, pricing basis, and revenue streams.]',
      isOptional: false,
      included: true,
    },
    {
      key: 'market_potential',
      title: 'Market Potential',
      content: tpl.standardMarketParagraph,
      isOptional: true,
      included: true,
    },
    {
      key: 'marketing_strategy',
      title: 'Marketing Strategy',
      content: '[Enter sales channels, customer acquisition methods, credit policy, and distribution strategy.]',
      isOptional: true,
      included: true,
    },
    {
      key: 'technical_operational',
      title: 'Technical and Operational Details',
      content: tpl.standardTechnicalParagraph,
      isOptional: false,
      included: true,
    },
    {
      key: 'infrastructure_location',
      title: 'Infrastructure and Location',
      content: '[Provide details of land/premises ownership or lease status, connectivity, power, water, and utility arrangements.]',
      isOptional: true,
      included: true,
    },
    {
      key: 'machinery_equipment',
      title: 'Machinery and Equipment',
      content: 'Fixed assets proposed for acquisition, along with depreciation method and useful life/rate assumptions, are detailed in the Project Cost and Depreciation Schedule sections.',
      isOptional: true,
      included: true,
    },
    {
      key: 'manpower',
      title: 'Manpower Requirements',
      content: '[Specify total staff strength including skilled, semi-skilled, supervisory, and administrative personnel.]',
      isOptional: true,
      included: true,
    },
    {
      key: 'implementation_schedule',
      title: 'Project Implementation Schedule',
      content: 'The indicative milestone schedule from premises readiness to commercial commencement is summarised below from the applicant inputs.',
      isOptional: true,
      included: true,
    },
    {
      key: 'project_cost',
      title: 'Project Cost',
      content: 'The total project outlay is compiled across land & building, plant & machinery, other fixed assets, pre-operative expenses, and initial working capital requirements.',
      isOptional: false,
      included: true,
    },
    {
      key: 'means_of_finance',
      title: 'Means of Finance',
      content: 'Funding sources comprise promoter/partner contribution, proposed bank term loan, working capital limit, unsecured loans, and eligible subsidies (with anticipated subsidies clearly separated from assured funds).',
      isOptional: false,
      included: true,
    },
    {
      key: 'financial_performance',
      title: 'Historical Financial Performance',
      content: isExisting
        ? 'Actual and provisional historical financial statements are presented separately from projected statements for comparative appraisal.'
        : 'Historical statements are not applicable for a newly proposed enterprise.',
      isOptional: true,
      included: isExisting,
    },
    {
      key: 'financial_projections',
      title: 'Financial Projections',
      content:
        'Projected Profit & Loss Accounts and Balance Sheets are deterministically calculated from user-specified revenue, expense, depreciation, loan, working capital, and tax assumptions. Indian financial years (1 April to 31 March) are used throughout.',
      isOptional: false,
      included: true,
    },
    {
      key: 'loan_repayment',
      title: 'Loan Repayment Schedule',
      content: 'Term loan repayment schedules reflect opening balances, moratorium periods, interest rates, principal repayments, and closing balances strictly from disbursement onward.',
      isOptional: false,
      included: true,
    },
    {
      key: 'dscr_analysis',
      title: 'DSCR Analysis',
      content:
        'Debt Service Coverage Ratio (DSCR) is computed using the convention: (PAT + Depreciation + Interest on Term Loans) ÷ (Principal Repayment + Interest on Term Loans). Average DSCR excludes years with zero debt servicing. DSCR figures are presented strictly for analytical review and are not represented as bank-approved.',
      isOptional: false,
      included: true,
    },
    {
      key: 'conclusion',
      title: 'Conclusion',
      content:
        'The foregoing financial schedules and assumptions are submitted for appraisal by the lending institution. Actual operating outcomes will depend on execution, market conditions, and operational performance relative to the assumptions entered by the applicant.',
      isOptional: false,
      included: true,
    },
  ];

  return chapters.map((ch, idx) => ({
    id: `ch_${ch.key}`,
    sectionKey: ch.key,
    title: ch.title,
    content: ch.content,
    sortOrder: idx,
    included: ch.included,
    isOptional: ch.isOptional,
    customTable: null,
    imageFilename: null,
  }));
}

export function createBlankProjectReport(params: {
  id: string;
  businessId: string;
  title: string;
  businessName: string;
  category: BusinessCategory;
  constitution: ConstitutionType;
  proposalNatures: ProposalNature[];
  projectLocation: string;
  firstProjectionYear: number;
  projectionYears: number;
  defaultDepreciationMethod?: 'SLM' | 'WDV';
}): ProjectReportData {
  const tpl = SECTOR_TEMPLATES[params.category];
  const isExisting = isExistingBusinessProposal(params.proposalNatures);
  const n = Math.max(1, Math.min(10, params.projectionYears || 5));

  return {
    id: params.id,
    businessId: params.businessId,
    title: params.title,
    businessCategory: params.category,
    proposalNatures: params.proposalNatures,
    constitution: params.constitution,
    projectLocation: params.projectLocation,
    firstProjectionYear: params.firstProjectionYear,
    projectionYears: n,
    status: 'DRAFT',
    business: {
      id: params.businessId,
      name: params.businessName,
      tradeName: '',
      constitution: params.constitution,
      category: params.category,
      registeredAddress: params.projectLocation,
      premisesAddress: params.projectLocation,
      district: '',
      state: '',
      pinCode: '',
      phone: '',
      email: '',
      pan: '',
      gstin: '',
      udyamNumber: '',
      establishmentDate: '',
      natureOfActivity: tpl.label,
      nicCode: '',
      website: '',
      locations: [],
      promoters: [],
    },
    background: {
      historyNarrative: isExisting ? '' : tpl.standardIntroParagraph,
      existingProductsServices: '',
      existingCustomerBase: '',
      existingInfrastructure: '',
      existingTurnoverSummary: '',
      reasonForFinance: '',
      businessOpportunity: '',
      projectObjectives: '',
      proposedCommencementDate: '',
      commercialOperationsDate: '',
      originalCommencementDate: '',
      yearsOfOperation: 0,
    },
    technical: {
      descriptionOfActivity: '',
      productsOrServicesSummary: '',
      targetCustomers: '',
      targetGeographicalMarket: '',
      marketingStrategy: '',
      salesChannels: '',
      existingCompetition: '',
      competitiveAdvantages: '',
      expectedDemand: '',
      rawMaterialAvailability: '',
      labourAvailability: '',
      utilitiesRequired: '',
      infrastructureSummary: '',
      operationalRequirements: '',
      customFields: tpl.customFields.map((f) => ({ key: f.key, label: f.label, value: '' })),
      items: [],
      landDetails: '',
      buildingDetails: '',
      premisesStatus: 'PROPOSED',
      totalEmployees: 0,
      skilledEmployees: 0,
      unskilledEmployees: 0,
      productionCycleDays: 0,
      inventoryHoldingDays: 0,
      supplierCreditDays: 0,
      customerCreditDays: 0,
      landAreaNote: '',
      leaseOrOwnershipNote: '',
      implementationMilestones: tpl.suggestedMilestones.map((m, i) => ({
        id: `ms_${i + 1}`,
        milestone: m,
        targetDate: '',
        status: 'PENDING',
        remarks: '',
      })),
    },
    projectCosts: [],
    financeSources: [],
    historicalFinancials: [],
    assumptions: {
      revenueMethod: 'GROWTH_RATE',
      baseYearRevenue: 0,
      revenueBaseSource: 'MANUAL',
      revenueGrowthByYear: Array(n).fill(0),
      revenueOverrides: Array(n).fill(null),
      otherIncomeByYear: Array(n).fill(0),
      expenses: tpl.defaultExpensePresets.map((p) => ({
        id: `exp_${p.key}`,
        key: p.key,
        label: p.label,
        group: p.group,
        method: p.method,
        baseValue: 0,
        growthRatePct: 0,
        byYear: Array(n).fill(0),
        isManualOverrideByYear: Array(n).fill(false),
      })),
      taxRatePctByYear: Array(n).fill(0),
      taxOverrides: Array(n).fill(null),
      carryForwardLoss: false,
      drawingsOrDividendsByYear: Array(n).fill(0),
      additionalCapitalByYear: Array(n).fill(0),
      workingCapital: {
        inventoryDays: 0,
        debtorDays: 0,
        creditorDays: 0,
        workingCapitalLoanLimit: 0,
        workingCapitalInterestPct: 0,
        workingCapitalUtilisationPctByYear: Array(n).fill(100),
        otherCurrentLiabilitiesByYear: Array(n).fill(0),
        otherCurrentAssetsByYear: Array(n).fill(0),
        loansAndAdvancesByYear: Array(n).fill(0),
        investmentsByYear: Array(n).fill(0),
        otherLiabilitiesByYear: Array(n).fill(0),
        preliminaryExpenseAmortYears: 5,
      },
      useOpeningFromHistorical: isExisting,
      openingOverrides: {
        cashAndBank: null,
        capital: null,
        reservesAndSurplus: null,
      },
      manualBalanceSheetOverrides: {},
      manualAdjustmentByYear: Array(n).fill(0),
      manualAdjustmentNotesByYear: Array(n).fill(''),
      loans: [],
      assets: [],
    },
    narratives: createDefaultNarrativeChapters(params.category, isExisting),
    documents: [],
  };
}
