
insert into public.clients (id, full_name, email, phone, home_city) values
 ('11111111-1111-1111-1111-111111111111','Victoria Ashford','victoria.ashford@example.com','+44 20 7946 0101','London'),
 ('22222222-2222-2222-2222-222222222222','Julien Moreau','julien.moreau@example.com','+33 1 70 18 99 00','Paris'),
 ('33333333-3333-3333-3333-333333333333','Dr. Marcus Hale','marcus.hale@example.com','+1 212 555 0147','New York');

insert into public.trips (id,title,destination,country,cover_image_url,start_date,end_date,summary,status,concierge_name,concierge_whatsapp) values
 ('aaaaaaa1-0000-0000-0000-000000000001','A Caribbean Holiday Escape','Sint Maarten','Sint Maarten / Saint-Martin','/images/sxm-bay.jpg','2026-12-18','2026-12-24','Six sun-drenched days between the Dutch and French sides — a private villa above Dawn Beach, a sunset catamaran to Tintamarre and candlelit dinners in Grand Case.','published','Amelia Richardson','17215550123'),
 ('aaaaaaa2-0000-0000-0000-000000000002','La Dolce Vita on the Amalfi Coast','Positano','Italy','/images/amalfi.jpg','2027-06-10','2027-06-17','A week of cliffside suites, private boat days to Capri and lemon-scented lunches.','published','Amelia Richardson','17215550123'),
 ('aaaaaaa3-0000-0000-0000-000000000003','Autumn in Kyoto','Kyoto','Japan','/images/kyoto.jpg','2025-11-12','2025-11-18','Ryokan stays, private temple visits and kaiseki dining during momiji season.','published','Daniel Okafor','17215550188'),
 ('aaaaaaa4-0000-0000-0000-000000000004','Template · Sint Maarten Long Weekend','Sint Maarten','Sint Maarten / Saint-Martin','/images/catamaran.jpg',null,null,'Reusable 4-day outline: arrival transfer, villa, catamaran day, Grand Case dinner.','draft','Amelia Richardson','17215550123');
update public.trips set is_template = true where id = 'aaaaaaa4-0000-0000-0000-000000000004';

insert into public.trip_clients values
 ('aaaaaaa1-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111'),
 ('aaaaaaa3-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111'),
 ('aaaaaaa2-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222'),
 ('aaaaaaa2-0000-0000-0000-000000000002','33333333-3333-3333-3333-333333333333');

insert into public.itinerary_items (trip_id,day_date,start_time,category,title,description,location,meeting_point,provider,confirmation_code,instructions,image_url,sort_order) values
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-18','14:35','flight','British Airways BA2157 · London Gatwick → SXM','Club World, seats 2A & 2B. Departs LGW 10:20.','Princess Juliana International Airport','Arrivals hall, VIP fast-track desk','British Airways','QX7P2L','Our greeter will hold a Golden Key sign beyond customs.',null,1),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-18','15:30','transfer','Private airport transfer','Mercedes V-Class with chilled towels and champagne.','SXM Airport → Villa Azure','Arrivals curb, Lane 1','Island Prestige Transfers','IPT-4471',null,null,2),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-18','16:30','accommodation','Villa Azure · Dawn Beach','Five-bedroom hillside villa with infinity pool, private chef on request and daily housekeeping.','Oyster Pond, Dawn Beach','Gate code shared on arrival','Azure Estates','VA-2026-1218','Check-in from 16:00. Your villa manager Sophie meets you at the door; gate code arrives by WhatsApp on landing.','/images/villa.jpg',3),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-19','10:00','car_rental','Range Rover Sport · 5 days','Delivered to the villa, full insurance included.','Villa Azure','Villa driveway','Caribbean Luxury Cars','CLC-88213','Bring your driving licence; deposit pre-authorised.',null,1),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-20','15:00','excursion','Sunset catamaran to Tintamarre','Private 52ft catamaran, snorkelling, open bar and sunset canapés.','Oyster Pond Marina','Dock B, look for "Seraphine"','Seraphine Charters','SER-1220','Swimwear, sunscreen and a light layer for the evening breeze.','/images/catamaran.jpg',1),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-21','20:00','dining','Dinner at Le Pressoir, Grand Case','Chef''s tasting menu, terrace table by the water.','Grand Case Boulevard','Chauffeur pick-up 19:30','Le Pressoir','Table for 2 · Ashford',null,'/images/dining.jpg',1),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-21','19:30','chauffeur','Private chauffeur · evening','Return trip villa ↔ Grand Case.','Villa Azure','Villa driveway','Golden Key Chauffeurs','GKC-0221',null,null,0),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-22','09:00','other','Beach day at Orient Bay','Reserved front-row loungers and lunch at Kontiki.','Orient Bay','Kontiki beach desk','Kontiki','KON-77',null,null,1),
 ('aaaaaaa1-0000-0000-0000-000000000001','2026-12-24','12:15','flight','British Airways BA2156 · SXM → London Gatwick','Club World, seats 2A & 2B.','Princess Juliana International Airport','Chauffeur pick-up from villa 09:45','British Airways','QX7P2L',null,null,1),
 ('aaaaaaa2-0000-0000-0000-000000000002','2027-06-10','16:00','accommodation','Le Sirenuse, Positano','Sea-view suites with private terraces.','Via Cristoforo Colombo, Positano','Reception','Le Sirenuse','LS-0610-MOR','Check-in 15:00. Luggage porters meet the car at the gate.','/images/amalfi.jpg',1),
 ('aaaaaaa2-0000-0000-0000-000000000002','2027-06-12','10:00','excursion','Private Riva to Capri','Full-day boat with skipper, Blue Grotto and lunch at Da Paolino.','Positano Marina','Pier 3','Amalfi Yachting','AY-5521',null,null,1),
 ('aaaaaaa3-0000-0000-0000-000000000003','2025-11-12','15:00','accommodation','Tawaraya Ryokan','Traditional ryokan with garden-view rooms.','Nakagyo, Kyoto','Main entrance','Tawaraya','TW-1112',null,'/images/kyoto.jpg',1),
 ('aaaaaaa4-0000-0000-0000-000000000004',null,'15:00','transfer','Private airport transfer','VIP greet and transfer to villa.','SXM Airport','Arrivals','Island Prestige Transfers',null,null,null,1),
 ('aaaaaaa4-0000-0000-0000-000000000004',null,'15:00','excursion','Sunset catamaran','Private charter with open bar.','Oyster Pond Marina','Dock B','Seraphine Charters',null,null,null,2);

insert into public.payments (trip_id,description,amount,amount_paid,currency,due_date,status,payment_link) values
 ('aaaaaaa1-0000-0000-0000-000000000001','Villa Azure · deposit',8400,8400,'USD','2026-10-01','paid',null),
 ('aaaaaaa1-0000-0000-0000-000000000001','Villa Azure · balance & experiences',12650,0,'USD','2026-12-10','pending','https://example.com/pay/golden-key-ashford'),
 ('aaaaaaa2-0000-0000-0000-000000000002','Amalfi journey · deposit',9500,4750,'EUR','2027-02-01','partial','https://example.com/pay/golden-key-moreau'),
 ('aaaaaaa3-0000-0000-0000-000000000003','Kyoto journey',14200,14200,'USD','2025-09-15','paid',null);

insert into public.experiences (title,destination,category,description,image_url,price_from,currency) values
 ('Sunset Catamaran to Tintamarre','Sint Maarten','Sea','Private crewed catamaran, snorkelling and champagne at golden hour.','/images/catamaran.jpg',2400,'USD'),
 ('Barefoot Chef''s Table on the Sand','Sint Maarten','Dining','A private chef, candlelit table and the Caribbean as your backdrop.','/images/dining.jpg',1800,'USD'),
 ('In-Villa Spa Ritual','Sint Maarten','Wellness','Two therapists, 90-minute signature treatment at your villa.','/images/villa.jpg',650,'USD'),
 ('Private Riva to Capri','Amalfi Coast','Sea','A day aboard a classic Riva with skipper and island lunch.','/images/amalfi.jpg',3200,'EUR'),
 ('Private Tea Ceremony & Temple Walk','Kyoto','Culture','An after-hours temple visit and ceremony with a tea master.','/images/kyoto.jpg',900,'USD');
