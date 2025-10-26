-- Phase 2: Enhanced Pedagogy - Multi-turn dialogue and real-world examples

-- Create tutor_conversations table for Socratic dialogue
CREATE TABLE IF NOT EXISTS public.tutor_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tutor_type TEXT NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Create real_world_examples table with India-focused content
CREATE TABLE IF NOT EXISTS public.real_world_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  academic_level TEXT NOT NULL,
  example_title TEXT NOT NULL,
  example_description TEXT NOT NULL,
  context TEXT NOT NULL, -- 'india', 'global', 'universal'
  difficulty TEXT NOT NULL, -- 'basic', 'intermediate', 'advanced'
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.tutor_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.real_world_examples ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tutor_conversations
CREATE POLICY "Students can view their own conversations"
ON public.tutor_conversations
FOR SELECT
TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "Students can create their own conversations"
ON public.tutor_conversations
FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own conversations"
ON public.tutor_conversations
FOR UPDATE
TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' conversations"
ON public.tutor_conversations
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = tutor_conversations.student_id
  )
);

-- RLS Policies for real_world_examples (read-only for all authenticated users)
CREATE POLICY "All authenticated users can view examples"
ON public.real_world_examples
FOR SELECT
TO authenticated
USING (true);

-- Create indexes for performance
CREATE INDEX idx_tutor_conversations_question ON tutor_conversations(question_id);
CREATE INDEX idx_tutor_conversations_student ON tutor_conversations(student_id);
CREATE INDEX idx_tutor_conversations_active ON tutor_conversations(is_active);
CREATE INDEX idx_real_world_examples_subject ON real_world_examples(subject);
CREATE INDEX idx_real_world_examples_topic ON real_world_examples(topic);
CREATE INDEX idx_real_world_examples_level ON real_world_examples(academic_level);

-- Seed real-world examples (India-focused)
INSERT INTO public.real_world_examples (subject, topic, academic_level, example_title, example_description, context, difficulty, tags) VALUES
-- Math Examples
('Math', 'Algebra', 'high-school', 'Mobile Recharge Plans', 'Compare two mobile plans: Plan A costs ₹199 with ₹1.50/min, Plan B costs ₹299 with ₹1/min. When does Plan B become cheaper? Set up equation: 199 + 1.5x = 299 + x', 'india', 'intermediate', ARRAY['linear-equations', 'real-world', 'cost-analysis']),
('Math', 'Percentages', 'middle-school', 'GST Calculation', 'A cricket bat costs ₹1000 before tax. With 18% GST, final price = 1000 + (18% of 1000) = ₹1180. Understanding percentage addition in shopping.', 'india', 'basic', ARRAY['percentages', 'shopping', 'gst']),
('Math', 'Geometry', 'high-school', 'Cricket Field Area', 'A rectangular cricket practice ground is 50m × 30m. Find area for grass seeding. Area = length × width = 1500 sq meters. Cost at ₹20/sq meter = ₹30,000.', 'india', 'intermediate', ARRAY['area', 'rectangles', 'sports']),
('Math', 'Trigonometry', 'high-school', 'Building Height Measurement', 'Standing 30m from Qutub Minar, angle of elevation is 60°. Height = distance × tan(angle) = 30 × √3 ≈ 52m. Real surveying technique!', 'india', 'advanced', ARRAY['trigonometry', 'angles', 'measurement']),
('Math', 'Statistics', 'college', 'IPL Match Analysis', 'Virat Kohli scores: 45, 67, 89, 34, 78. Mean = sum/5 = 62.6. Median = middle value = 67. Understanding cricket statistics!', 'india', 'intermediate', ARRAY['mean', 'median', 'cricket']),

-- Physics Examples
('Physics', 'Mechanics', 'high-school', 'Bike Braking Distance', 'A bike at 54 km/h (15 m/s) brakes with deceleration 5 m/s². Stopping distance = v²/(2a) = 225/10 = 22.5m. Why maintaining distance matters!', 'india', 'intermediate', ARRAY['motion', 'kinematics', 'road-safety']),
('Physics', 'Electricity', 'middle-school', 'Power Bill Calculation', 'AC consumes 1500W for 5 hours daily. Energy = 1.5kW × 5h × 30 days = 225 units. At ₹6/unit = ₹1350/month. Understanding electricity costs.', 'india', 'basic', ARRAY['power', 'energy', 'electricity-bill']),
('Physics', 'Optics', 'high-school', 'Solar Panel Angle', 'In Mumbai (19°N latitude), optimal solar panel angle = latitude angle for maximum sunlight absorption. Tilt matters for efficiency!', 'india', 'advanced', ARRAY['light', 'energy', 'solar-power']),
('Physics', 'Thermodynamics', 'college', 'Pressure Cooker Science', 'At higher pressure (15 psi), water boils at 121°C instead of 100°C. Food cooks faster due to higher temperature. PV=nRT in action!', 'india', 'intermediate', ARRAY['pressure', 'temperature', 'cooking']),
('Physics', 'Waves', 'high-school', '4G Signal Propagation', 'Mobile towers use 1800 MHz frequency. Wavelength = speed/frequency = 3×10⁸/1.8×10⁹ = 0.167m. Why obstacles block signals!', 'india', 'advanced', ARRAY['waves', 'frequency', 'telecommunications']),

-- Chemistry Examples
('Chemistry', 'Acids and Bases', 'middle-school', 'Nimbu Pani pH', 'Lemon juice (citric acid) has pH 2-3. Adding sugar does not change pH, but adding water dilutes it. Acids taste sour, bases bitter.', 'india', 'basic', ARRAY['acids', 'ph', 'food-science']),
('Chemistry', 'Organic Chemistry', 'high-school', 'Ghee vs Vegetable Oil', 'Ghee has saturated fats (single bonds), solid at room temp. Vegetable oil has unsaturated fats (double bonds), liquid. Hydrogenation converts oil to solid.', 'india', 'intermediate', ARRAY['organic', 'fats', 'cooking']),
('Chemistry', 'Electrochemistry', 'college', 'Car Battery Working', 'Lead-acid battery: Pb + PbO₂ + H₂SO₄ produces electricity through redox reactions. Charging reverses the reaction. 12V from 6 cells × 2V each.', 'india', 'advanced', ARRAY['electrochemistry', 'batteries', 'automobiles']),
('Chemistry', 'Chemical Kinetics', 'high-school', 'Milk Souring Rate', 'At 5°C (fridge), milk lasts 5 days. At 30°C (room temp), only 1 day. Every 10°C rise doubles reaction rate (spoilage). Arrhenius equation!', 'india', 'intermediate', ARRAY['kinetics', 'temperature', 'food-preservation']),
('Chemistry', 'Inorganic Chemistry', 'high-school', 'Water Purification', 'Alum (Al₂(SO₄)₃) coagulates dirt particles in water treatment. Al³⁺ ions neutralize negative charges, particles settle. Used in municipal water plants.', 'india', 'intermediate', ARRAY['inorganic', 'water', 'purification']),

-- Biology Examples
('Biology', 'Genetics', 'high-school', 'Family Eye Color Inheritance', 'Parents with brown eyes (Bb) can have blue-eyed child (bb) with 25% probability. Punnett square: BB, Bb, Bb, bb. Mendelian inheritance!', 'universal', 'intermediate', ARRAY['genetics', 'inheritance', 'family']),
('Biology', 'Human Physiology', 'middle-school', 'Digestion of Roti', 'Chewing breaks roti mechanically. Saliva amylase starts starch breakdown. Stomach churns, small intestine absorbs glucose. Glucose enters blood for energy.', 'india', 'basic', ARRAY['digestion', 'nutrition', 'food']),
('Biology', 'Ecology', 'high-school', 'Monsoon and Food Chains', 'Heavy rains → plankton bloom → more fish → more birds. Disruption affects entire ecosystem. Interconnected food webs in action!', 'india', 'intermediate', ARRAY['ecology', 'food-chains', 'seasons']),
('Biology', 'Cell Biology', 'college', 'Antibiotic Resistance', 'Bacteria with resistance genes survive antibiotic treatment. They multiply, creating resistant population. Natural selection + incomplete treatment = superbugs!', 'universal', 'advanced', ARRAY['evolution', 'bacteria', 'medicine']),
('Biology', 'Plant Physiology', 'high-school', 'Rice Farming Photosynthesis', 'Paddy fields submerged in water still photosynthesize. Leaves above water: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂. Green Revolution science!', 'india', 'intermediate', ARRAY['photosynthesis', 'agriculture', 'plants']),

-- Computer Science Examples
('Computer Science', 'Arrays', 'high-school', 'Contact List Storage', 'Phone stores 500 contacts in array. Finding "Raj" requires checking each element (O(n)). Sorting contacts makes search faster using binary search (O(log n)).', 'universal', 'intermediate', ARRAY['data-structures', 'arrays', 'searching']),
('Computer Science', 'Algorithms', 'college', 'Google Maps Route Finding', 'Dijkstra algorithm finds shortest route between Mumbai stations. Considers distance, traffic (weights). Graph data structure represents road network.', 'india', 'advanced', ARRAY['graphs', 'algorithms', 'navigation']),
('Computer Science', 'Recursion', 'high-school', 'WhatsApp Forward Chain', 'Message forwarded to 3 friends, each forwards to 3 more. Level 1: 3, Level 2: 9, Level 3: 27. Recursive growth: f(n) = 3 × f(n-1).', 'universal', 'intermediate', ARRAY['recursion', 'exponential-growth', 'social-media']),
('Computer Science', 'Databases', 'college', 'Flipkart Order System', 'SQL database stores: users table (id, name, email), orders table (id, user_id, product, amount). JOIN queries link customer to their orders. Relational model!', 'india', 'advanced', ARRAY['sql', 'databases', 'e-commerce']),
('Computer Science', 'Time Complexity', 'high-school', 'Instagram Feed Loading', 'Loading 100 posts: O(n) if checking each. Adding filters (sorting by likes): O(n log n). Understanding why apps slow down with more data!', 'universal', 'intermediate', ARRAY['complexity', 'algorithms', 'performance']);

COMMENT ON TABLE tutor_conversations IS 'Stores multi-turn Socratic dialogue between students and AI tutors';
COMMENT ON TABLE real_world_examples IS 'Real-world examples database for contextual learning (India-focused + global)';