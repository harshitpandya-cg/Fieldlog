require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Task = require('../src/models/Task');
const Report = require('../src/models/Report');
const Notification = require('../src/models/Notification');
const { DEFAULT_CHECKLISTS } = require('../src/controllers/taskController');

async function seedDatabase() {
  try {
    console.log('[Seed] Connecting to database...');
    await connectDB();

    console.log('[Seed] Clearing existing demo data...');
    await User.deleteMany({});
    await Task.deleteMany({});
    await Report.deleteMany({});
    await Notification.deleteMany({});

    // 1. Create Default Supervisor
    const supervisorEmail = process.env.SEED_SUPERVISOR_EMAIL || 'supervisor@fieldlog.org';
    const supervisorPassword = process.env.SEED_SUPERVISOR_PASSWORD || 'FieldLog2026!';
    const supervisorName = process.env.SEED_SUPERVISOR_NAME || 'Alex Morgan';

    const supervisor = new User({
      name: supervisorName,
      email: supervisorEmail,
      passwordHash: supervisorPassword, // pre-save hook will hash
      phone: '+1 (555) 019-2834',
      department: 'Central Operations & Infrastructure',
      role: 'supervisor',
      isActive: true,
    });
    await supervisor.save();
    console.log(`[Seed] Created Supervisor: ${supervisor.name} (${supervisor.email})`);

    // 2. Create Field Inspectors
    const inspectorsData = [
      {
        name: 'Jordan Rivera',
        email: 'jordan.rivera@fieldlog.org',
        password: 'FieldLog2026!',
        phone: '+1 (555) 742-9912',
        department: 'Roadways & Pavement Division',
      },
      {
        name: 'Samira Patel',
        email: 'samira.patel@fieldlog.org',
        password: 'FieldLog2026!',
        phone: '+1 (555) 813-4420',
        department: 'Water & Drainage Works',
      },
      {
        name: 'Marcus Vance',
        email: 'marcus.vance@fieldlog.org',
        password: 'FieldLog2026!',
        phone: '+1 (555) 304-1882',
        department: 'Electrical & Street Lighting',
      },
    ];

    const createdInspectors = [];
    for (const insp of inspectorsData) {
      const inspectorUser = new User({
        name: insp.name,
        email: insp.email,
        passwordHash: insp.password,
        phone: insp.phone,
        department: insp.department,
        role: 'inspector',
        isActive: true,
      });
      await inspectorUser.save();
      createdInspectors.push(inspectorUser);
      console.log(`[Seed] Created Inspector: ${inspectorUser.name} (${inspectorUser.email})`);
    }

    // 3. Create Sample Inspection Tasks across Infrastructure Categories
    const sampleTasks = [
      {
        title: 'Main Street & 5th Avenue Pothole Inspection',
        description: 'Multiple citizens reported severe pothole damage near the crosswalk following recent frost heave. Measure depths and evaluate traffic hazard.',
        category: 'road_potholes',
        priority: 'high',
        assignedTo: createdInspectors[0]._id, // Jordan
        assignedBy: supervisor._id,
        location: {
          type: 'Point',
          coordinates: [-73.985131, 40.748817], // Longitude, Latitude (Empire State vicinity)
          address: 'Main St & 5th Ave Intersection, Downtown',
          siteName: 'Downtown Crosswalk Corridor',
        },
        deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // In 2 days
        specialInstructions: 'Inspect between 09:00 and 11:00 AM to avoid heavy commuter congestion. Wear high-visibility safety vest.',
        status: 'assigned',
        checklistTemplate: DEFAULT_CHECKLISTS.road_potholes,
      },
      {
        title: 'North Basin Storm Drain Intake Clearance',
        description: 'Inspect runoff culverts and drainage grates along North Basin Parkway ahead of forecasted heavy rainfall.',
        category: 'drainage_systems',
        priority: 'critical',
        assignedTo: createdInspectors[1]._id, // Samira
        assignedBy: supervisor._id,
        location: {
          type: 'Point',
          coordinates: [-73.9712, 40.7648],
          address: '420 North Basin Parkway, West Intake Gate',
          siteName: 'Culvert Intake #14',
        },
        deadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // In 1 day
        specialInstructions: 'Check for heavy debris buildup at grating and measure sediment silt level in outflow ditch.',
        status: 'in_progress',
        checklistTemplate: DEFAULT_CHECKLISTS.drainage_systems,
      },
      {
        title: 'Industrial Boulevard Streetlight Outage Survey',
        description: 'Night patrol noted 4 consecutive luminaires dark along Industrial Boulevard. Check pole ground wiring and fixture condition.',
        category: 'streetlights',
        priority: 'medium',
        assignedTo: createdInspectors[2]._id, // Marcus
        assignedBy: supervisor._id,
        location: {
          type: 'Point',
          coordinates: [-73.9928, 40.7306],
          address: '880 Industrial Boulevard, East Sector',
          siteName: 'Pole Cluster #88-92',
        },
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // In 3 days
        specialInstructions: 'Ensure bucket truck clearance. Verify photocell sensitivity on mast arms.',
        status: 'assigned',
        checklistTemplate: DEFAULT_CHECKLISTS.streetlights,
      },
      {
        title: 'Civic Plaza Fountain & Pavilion Maintenance Check',
        description: 'Quarterly public facility safety review. Check plumbing shutoffs, handicap access ramps, and handrail integrity.',
        category: 'public_facilities',
        priority: 'low',
        assignedTo: createdInspectors[0]._id, // Jordan
        assignedBy: supervisor._id,
        location: {
          type: 'Point',
          coordinates: [-73.9814, 40.7527],
          address: 'Civic Plaza Center, 100 Grand Way',
          siteName: 'Civic Plaza Pavilion',
        },
        deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // In 5 days
        specialInstructions: 'Document any cracked pavement flagstones near the fountain steps.',
        status: 'accepted',
        checklistTemplate: DEFAULT_CHECKLISTS.public_facilities,
      },
    ];

    const createdTasks = [];
    for (const taskData of sampleTasks) {
      const task = new Task(taskData);
      await task.save();
      createdTasks.push(task);

      // Create assigned notification
      await Notification.create({
        userId: task.assignedTo,
        type: 'task_assigned',
        title: `Assigned: ${task.title}`,
        message: `Supervisor assigned you to inspect ${task.location.address}. Deadline: ${task.deadline.toLocaleDateString()}`,
        relatedTaskId: task._id,
      });

      console.log(`[Seed] Created Task: "${task.title}" (${task.priority.toUpperCase()})`);
    }

    // 4. Create an existing completed inspection report awaiting review
    const sampleReportTask = createdTasks[1]; // North Basin Storm Drain
    const sampleReport = new Report({
      clientReportId: 'a1b2c3d4-e5f6-47a8-9b0c-1d2e3f4a5b6c',
      taskId: sampleReportTask._id,
      inspectorId: sampleReportTask.assignedTo,
      observations: [
        {
          id: 'obs-seed-1',
          title: 'Heavy debris and tree limb blockage at grate entrance',
          category: 'Intake',
          description: 'Accumulation of branches and organic waste reducing intake aperture by approximately 45%. Risk of road flooding during heavy rain.',
          severity: 'high',
          condition: 'Poor',
          photos: ['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800'],
          location: {
            latitude: 40.7648,
            longitude: -73.9712,
            accuracy: 4.2,
          },
          capturedAt: new Date(),
        },
        {
          id: 'obs-seed-2',
          title: 'Minor concrete spalling along apron header',
          category: 'Structure',
          description: 'Surface concrete degradation on east side of intake headwall. Rebar is not yet exposed.',
          severity: 'medium',
          condition: 'Fair',
          photos: ['https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?w=800'],
          location: {
            latitude: 40.7649,
            longitude: -73.9711,
            accuracy: 3.8,
          },
          capturedAt: new Date(),
        },
      ],
      checklist: [
        { itemId: 'dr-1', text: 'Stormwater grate & drain intake clear of debris', status: 'not_completed', notes: 'Grate partially blocked by tree limbs' },
        { itemId: 'dr-2', text: 'Sediment buildup and silt accumulation checked', status: 'completed', notes: 'Sediment depth acceptable at 5cm' },
        { itemId: 'dr-3', text: 'Culvert structural cracks or collapse risk inspected', status: 'completed', notes: 'Apron spalling noted in observation' },
        { itemId: 'dr-4', text: 'Water outflow and backflow hazards verified', status: 'completed', notes: 'Gravity outflow channel is unobstructed' },
        { itemId: 'dr-5', text: 'Photographs of drain intake and outlet captured', status: 'completed', notes: '2 photographs attached' },
      ],
      location: {
        latitude: 40.7648,
        longitude: -73.9712,
        accuracy: 4.2,
        address: '420 North Basin Parkway, West Intake Gate',
      },
      photoUrls: [
        'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800',
        'https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?w=800',
      ],
      inspectionDate: new Date(),
      synchronizationVersion: 1,
      reviewStatus: 'submitted',
    });

    await sampleReport.save();
    sampleReportTask.status = 'submitted';
    sampleReportTask.completedReportId = sampleReport._id;
    await sampleReportTask.save();

    await Notification.create({
      userId: supervisor._id,
      type: 'report_submitted',
      title: `Report Ready for Review: ${sampleReportTask.title}`,
      message: `Inspector Samira Patel submitted an inspection report with 2 observations for review.`,
      relatedTaskId: sampleReportTask._id,
      relatedReportId: sampleReport._id,
    });

    console.log(`[Seed] Created Sample Report ready for Supervisor Review (ID: ${sampleReport._id})`);
    console.log('\n==================================================');
    console.log('   FIELDLOG SEED COMPLETE — READY FOR TESTING    ');
    console.log('==================================================');
    console.log('Supervisor Account:');
    console.log(`  Email:    ${supervisorEmail}`);
    console.log(`  Password: ${supervisorPassword}`);
    console.log('\nInspector Accounts:');
    inspectorsData.forEach((i) => {
      console.log(`  Email: ${i.email} | Password: ${i.password} | (${i.name})`);
    });
    console.log('==================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
    process.exit(1);
  }
}

seedDatabase();
