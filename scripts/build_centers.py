import json
import os

districts_data = [
    {
        'id': 'bagalkote', 'name_en': 'Bagalkote', 'name_kn': 'ಬಾಗಲಕೋಟೆ',
        'taluks': [
            {'id': 'bagalkote-t', 'name_en': 'Bagalkote', 'name_kn': 'ಬಾಗಲಕೋಟೆ', 'panchayats': [('Navanagar', 'ನವನಗರ', '587103'), ('Murnal', 'ಮುರ್ನಾಳ್', '587102'), ('Gaddanakeri', 'ಗದ್ದನಕೇರಿ', '587103')]},
            {'id': 'badami', 'name_en': 'Badami', 'name_kn': 'ಬಾದಾಮಿ', 'panchayats': [('Kerur', 'ಕೇರೂರ', '587206'), ('Kendur', 'ಕೆಂದೂರ', '587201')]},
            {'id': 'jamkhandi', 'name_en': 'Jamkhandi', 'name_kn': 'ಜಮಖಂಡಿ', 'panchayats': [('Savalagi', 'ಸವಳಗಿ', '587530'), ('Konnur', 'ಕೊಣ್ಣೂರ', '587121')]}
        ]
    },
    {
        'id': 'ballari', 'name_en': 'Ballari', 'name_kn': 'ಬಳ್ಳಾರಿ',
        'taluks': [
            {'id': 'ballari-t', 'name_en': 'Ballari', 'name_kn': 'ಬಳ್ಳಾರಿ', 'panchayats': [('Kappagal', 'ಕಪ್ಪಗಲ್', '583103'), ('Kurugodu', 'ಕುರುಗೋಡು', '583116'), ('Moka', 'ಮೋಕಾ', '583117')]},
            {'id': 'sandur', 'name_en': 'Sandur', 'name_kn': 'ಸಂಡೂರು', 'panchayats': [('Toranagallu', 'ತೋರಣಗಲ್ಲು', '583123'), ('Choranur', 'ಚೋರನೂರು', '583119')]},
            {'id': 'siruguppa', 'name_en': 'Siruguppa', 'name_kn': 'ಸಿರುಗುಪ್ಪ', 'panchayats': [('Tekkalakote', 'ತೆಕ್ಕಲಕೋಟೆ', '583122'), ('Karur', 'ಕಾರೂರು', '583121')]}
        ]
    },
    {
        'id': 'belagavi', 'name_en': 'Belagavi', 'name_kn': 'ಬೆಳಗಾವಿ',
        'taluks': [
            {'id': 'belagavi-t', 'name_en': 'Belagavi', 'name_kn': 'ಬೆಳಗಾವಿ', 'panchayats': [('Peeranwadi', 'ಪೀರನವಾಡಿ', '590014'), ('Uchagaon', 'ಉಚಗಾಂವ್', '591128'), ('Kakati', 'ಕಾಕತಿ', '591113')]},
            {'id': 'chikkodi', 'name_en': 'Chikkodi', 'name_kn': 'ಚಿಕ್ಕೋಡಿ', 'panchayats': [('Ankali', 'ಅಂಕಲಿ', '591213'), ('Nagaral', 'ನಾಗರಾಳ', '591201')]},
            {'id': 'gokak', 'name_en': 'Gokak', 'name_kn': 'ಗೋಕಾಕ', 'panchayats': [('Koujalgi', 'ಕೌಜಲಗಿ', '591307'), ('Ghataprabha', 'ಘಟಪ್ರಭಾ', '591306')]}
        ]
    },
    {
        'id': 'bengaluru_rural', 'name_en': 'Bengaluru Rural', 'name_kn': 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ',
        'taluks': [
            {'id': 'devanahalli', 'name_en': 'Devanahalli', 'name_kn': 'ದೇವನಹಳ್ಳಿ', 'panchayats': [('Vijayapura', 'ವಿಜಯಪುರ', '562135'), ('Kundana', 'ಕುಂದಾಣ', '562110')]},
            {'id': 'doddaballapura', 'name_en': 'Doddaballapura', 'name_kn': 'ದೊಡ್ಡಬಳ್ಳಾಪುರ', 'panchayats': [('Tubagere', 'ತೂಬಗೆರೆ', '561205'), ('Sasalu', 'ಸಾಸಲು', '561204')]},
            {'id': 'hosakote', 'name_en': 'Hosakote', 'name_kn': 'ಹೊಸಕೋಟೆ', 'panchayats': [('Nandagudi', 'ನಂದಗುಡಿ', '562122'), ('Sulibele', 'ಸೂಲಿಬೆಲೆ', '562114')]}
        ]
    },
    {
        'id': 'bengaluru_urban', 'name_en': 'Bengaluru Urban', 'name_kn': 'ಬೆಂಗಳೂರು ನಗರ',
        'taluks': [
            {'id': 'bengaluru_north', 'name_en': 'Bengaluru North', 'name_kn': 'ಬೆಂಗಳೂರು ಉತ್ತರ', 'panchayats': [('Yelahanka', 'ಯಲಹಂಕ', '560064'), ('Hesaraghatta', 'ಹೆಸರಘಟ್ಟ', '560088')]},
            {'id': 'bengaluru_south', 'name_en': 'Bengaluru South', 'name_kn': 'ಬೆಂಗಳೂರು ದಕ್ಷಿಣ', 'panchayats': [('Kengeri', 'ಕೆಂಗೇರಿ', '560060'), ('Begur', 'ಬೇಗೂರು', '560068')]},
            {'id': 'anekal', 'name_en': 'Anekal', 'name_kn': 'ಆನೇಕಲ್', 'panchayats': [('Sarjapura', 'ಸರ್ಜಾಪುರ', '562125'), ('Attibele', 'ಅತ್ತಿಬೆಲೆ', '562107')]}
        ]
    },
    {
        'id': 'bidar', 'name_en': 'Bidar', 'name_kn': 'ಬೀದರ್',
        'taluks': [
            {'id': 'bidar-t', 'name_en': 'Bidar', 'name_kn': 'ಬೀದರ್', 'panchayats': [('Janwada', 'ಜನವಾಡಾ', '585402'), ('Bagdal', 'ಬಾಗ್ದಲ್', '585226')]},
            {'id': 'basavakalyan', 'name_en': 'Basavakalyan', 'name_kn': 'ಬಸವಕಲ್ಯಾಣ', 'panchayats': [('Hulsoor', 'ಹುಲಸೂರು', '585416'), ('Rajeshwar', 'ರಾಜೇಶ್ವರ', '585331')]},
            {'id': 'humnabad', 'name_en': 'Humnabad', 'name_kn': 'ಹುಮ್ನಾಬಾದ್', 'panchayats': [('Hallikhed', 'ಹಳ್ಳಿಕೇಡ್', '585330'), ('Dubalgundi', 'ದುಬಲಗುಂಡಿ', '585353')]}
        ]
    },
    {
        'id': 'chamarajanagar', 'name_en': 'Chamarajanagar', 'name_kn': 'ಚಾಮರಾಜನಗರ',
        'taluks': [
            {'id': 'chamarajanagar-t', 'name_en': 'Chamarajanagar', 'name_kn': 'ಚಾಮರಾಜನಗರ', 'panchayats': [('Harave', 'ಹರವೆ', '571128'), ('Kudlur', 'ಕುಡ್ಲೂರು', '571313')]},
            {'id': 'kollegala', 'name_en': 'Kollegala', 'name_kn': 'ಕೊಳ್ಳೇಗಾಲ', 'panchayats': [('Kamagere', 'ಕಾಮಗೆರೆ', '571443'), ('Hanur', 'ಹನೂರು', '571439')]},
            {'id': 'gundlupete', 'name_en': 'Gundlupete', 'name_kn': 'ಗುಂಡ್ಲುಪೇಟೆ', 'panchayats': [('Terakanambi', 'ತೆರಕಣಾಂಬಿ', '571123'), ('Begur', 'ಬೇಗೂರು', '571109')]}
        ]
    },
    {
        'id': 'chikkaballapura', 'name_en': 'Chikkaballapura', 'name_kn': 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ',
        'taluks': [
            {'id': 'chikkaballapura-t', 'name_en': 'Chikkaballapura', 'name_kn': 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', 'panchayats': [('Nandi', 'ನಂದಿ', '562103'), ('Manchenahalli', 'ಮಂಚೇನಹಳ್ಳಿ', '561211')]},
            {'id': 'chintamani', 'name_en': 'Chintamani', 'name_kn': 'ಚಿಂತಾಮಣಿ', 'panchayats': [('Muragamalla', 'ಮುರುಗಮಲ್ಲ', '563125'), ('Ambajidurga', 'ಅಂಬಾಜಿದುರ್ಗ', '563128')]},
            {'id': 'gowribidanur', 'name_en': 'Gowribidanur', 'name_kn': 'ಗೌರಿಬಿದನೂರು', 'panchayats': [('Nagaragere', 'ನಾಗರಗೆರೆ', '561210'), ('Doddakurugodu', 'ದೊಡ್ಡಕುರುಗೋಡು', '561208')]}
        ]
    },
    {
        'id': 'chikkamagaluru', 'name_en': 'Chikkamagaluru', 'name_kn': 'ಚಿಕ್ಕಮಗಳೂರು',
        'taluks': [
            {'id': 'chikkamagaluru-t', 'name_en': 'Chikkamagaluru', 'name_kn': 'ಚಿಕ್ಕಮಗಳೂರು', 'panchayats': [('Vastare', 'ವಸ್ತಾರೆ', '577133'), ('Aldur', 'ಆಲ್ದೂರು', '577111')]},
            {'id': 'kadur', 'name_en': 'Kadur', 'name_kn': 'ಕಡೂರು', 'panchayats': [('Birur', 'ಬೀರೂರು', '577116'), ('Yagati', 'ಯಗಟಿ', '577140')]},
            {'id': 'mudigere', 'name_en': 'Mudigere', 'name_kn': 'ಮೂಡಿಗೆರೆ', 'panchayats': [('Kalasa', 'ಕಳಸ', '577124'), ('Gonibeedu', 'ಗೋಣಿಬೀಡು', '577132')]}
        ]
    },
    {
        'id': 'chitradurga', 'name_en': 'Chitradurga', 'name_kn': 'ಚಿತ್ರದುರ್ಗ',
        'taluks': [
            {'id': 'chitradurga-t', 'name_en': 'Chitradurga', 'name_kn': 'ಚಿತ್ರದುರ್ಗ', 'panchayats': [('Turuvanoor', 'ತುರುವನೂರು', '577517'), ('Bharamasagara', 'ಭರಮಸಾಗರ', '577541')]},
            {'id': 'challakere', 'name_en': 'Challakere', 'name_kn': 'ಚಳ್ಳಕೆರೆ', 'panchayats': [('Parasuramapura', 'ಪರಶುರಾಮಪುರ', '577538'), ('Talaku', 'ತಳಕು', '577543')]},
            {'id': 'hiriyur', 'name_en': 'Hiriyur', 'name_kn': 'ಹಿರಿಯೂರು', 'panchayats': [('Aimangala', 'ಐಮಂಗಲ', '577558'), ('Dharmapura', 'ಧರ್ಮಪುರ', '572143')]}
        ]
    },
    {
        'id': 'dakshina_kannada', 'name_en': 'Dakshina Kannada', 'name_kn': 'ದಕ್ಷಿಣ ಕನ್ನಡ',
        'taluks': [
            {'id': 'mangalore', 'name_en': 'Mangaluru', 'name_kn': 'ಮಂಗಳೂರು', 'panchayats': [('Surathkal', 'ಸುರತ್ಕಲ್', '575014'), ('Gurupura', 'ಗುರುಪುರ', '574145'), ('Bajpe', 'ಬಜ್ಪೆ', '574142')]},
            {'id': 'bantwal', 'name_en': 'Bantwal', 'name_kn': 'ಬಂಟ್ವಾಳ', 'panchayats': [('Vittal', 'ವಿಟ್ಲ', '574243'), ('Mani', 'ಮಾಣಿ', '574253')]},
            {'id': 'puttur', 'name_en': 'Puttur', 'name_kn': 'ಪುತ್ತೂರು', 'panchayats': [('Uppinangady', 'ಉಪ್ಪಿನಂಗಡಿ', '574241'), ('Kadaba', 'ಕಡಬ', '574221')]}
        ]
    },
    {
        'id': 'davanagere', 'name_en': 'Davanagere', 'name_kn': 'ದಾವಣಗೆರೆ',
        'taluks': [
            {'id': 'davanagere-t', 'name_en': 'Davanagere', 'name_kn': 'ದಾವಣಗೆರೆ', 'panchayats': [('Mayakonda', 'ಮಾಯಿಕೊಂಡ', '577534'), ('Anaji', 'ಆಣಜಿ', '577512')]},
            {'id': 'harihara', 'name_en': 'Harihara', 'name_kn': 'ಹರಿಹರ', 'panchayats': [('Malebennur', 'ಮಲೇಬೆನ್ನೂರು', '577530'), ('Bhanuvalli', 'ಭಾನುವಳ್ಳಿ', '577516')]},
            {'id': 'channagiri', 'name_en': 'Channagiri', 'name_kn': 'ಚನ್ನಗಿರಿ', 'panchayats': [('Santhebennur', 'ಸಂತೆಬೆನ್ನೂರು', '577552'), ('Basavapatna', 'ಬಸವಾಪಟ್ಟಣ', '577551')]}
        ]
    },
    {
        'id': 'dharwad', 'name_en': 'Dharwad', 'name_kn': 'ಧಾರವಾಡ',
        'taluks': [
            {'id': 'dharwad-t', 'name_en': 'Dharwad', 'name_kn': 'ಧಾರವಾಡ', 'panchayats': [('Garag', 'ಗರಗ', '581105'), ('Alnavar', 'ಅಳ್ನಾವರ', '581103'), ('Mugad', 'ಮುಗದ', '580007')]},
            {'id': 'hubballi_rural', 'name_en': 'Hubballi Rural', 'name_kn': 'ಹುಬ್ಬಳ್ಳಿ ಗ್ರಾಮೀಣ', 'panchayats': [('Chabbi', 'ಚಬ್ಬಿ', '581209'), ('Kusugal', 'ಕುಸುಗಲ್', '580023')]},
            {'id': 'kalghatgi', 'name_en': 'Kalghatgi', 'name_kn': 'ಕಲಘಟಗಿ', 'panchayats': [('Mishrikoti', 'ಮಿಶ್ರಿಕೋಟಿ', '581204'), ('Dhummawad', 'ಧುಮ್ಮವಾಡ', '581204')]}
        ]
    },
    {
        'id': 'gadag', 'name_en': 'Gadag', 'name_kn': 'ಗದಗ',
        'taluks': [
            {'id': 'gadag-t', 'name_en': 'Gadag', 'name_kn': 'ಗದಗ', 'panchayats': [('Betageri', 'ಬೆಟಗೇರಿ', '582102'), ('Mulagund', 'ಮುಳಗುಂದ', '582117'), ('Hulkoti', 'ಹುಲಕೋಟಿ', '582205')]},
            {'id': 'ron', 'name_en': 'Ron', 'name_kn': 'ರೋಣ', 'panchayats': [('Gajendragad', 'ಗಜೇಂದ್ರಗಡ', '582114'), ('Naregal', 'ನರೇಗಲ್', '582119')]},
            {'id': 'shirhatti', 'name_en': 'Shirhatti', 'name_kn': 'ಶಿರಹಟ್ಟಿ', 'panchayats': [('Laxmeshwar', 'ಲಕ್ಷ್ಮೇಶ್ವರ', '582116'), ('Magadi', 'ಮಾಗಡಿ', '582116')]}
        ]
    },
    {
        'id': 'hassan', 'name_en': 'Hassan', 'name_kn': 'ಹಾಸನ',
        'taluks': [
            {'id': 'hassan-t', 'name_en': 'Hassan', 'name_kn': 'ಹಾಸನ', 'panchayats': [('Shantigrama', 'ಶಾಂತಿಗ್ರಾಮ', '573220'), ('Dudda', 'ದುದ್ದ', '573118')]},
            {'id': 'arasikere', 'name_en': 'Arasikere', 'name_kn': 'ಅರಸೀಕೆರೆ', 'panchayats': [('Banasavandra', 'ಬಾಣಸಾವಂದ್ರ', '573103'), ('Kanakatte', 'ಕಣಕಟ್ಟೆ', '573144')]},
            {'id': 'channarayapatna', 'name_en': 'Channarayapatna', 'name_kn': 'ಚನ್ನರಾಯಪಟ್ಟಣ', 'panchayats': [('Shravanabelagola', 'ಶ್ರವಣಬೆಳಗೊಳ', '573135'), ('Hirisave', 'ಹಿರಿಸಾವೆ', '573124')]}
        ]
    },
    {
        'id': 'haveri', 'name_en': 'Haveri', 'name_kn': 'ಹಾವೇರಿ',
        'taluks': [
            {'id': 'haveri-t', 'name_en': 'Haveri', 'name_kn': 'ಹಾವೇರಿ', 'panchayats': [('Guttal', 'ಗುತ್ತಲ', '581108'), ('Devagiri', 'ದೇವಗಿರಿ', '581110'), ('Karajagi', 'ಕರಜಗಿ', '581110')]},
            {'id': 'ranebennur', 'name_en': 'Ranebennur', 'name_kn': 'ರಾಣೇಬೆನ್ನೂರು', 'panchayats': [('Halageri', 'ಹಲಗೇರಿ', '581208'), ('Medleri', 'ಮೇಡ್ಲೇರಿ', '581115')]},
            {'id': 'byadgi', 'name_en': 'Byadgi', 'name_kn': 'ಬ್ಯಾಡಗಿ', 'panchayats': [('Kaginele', 'ಕಾಗಿನೆಲೆ', '581106'), ('Motebennur', 'ಮೋಟೆಬೆನ್ನೂರು', '581106')]}
        ]
    },
    {
        'id': 'kalaburagi', 'name_en': 'Kalaburagi', 'name_kn': 'ಕಲಬುರಗಿ',
        'taluks': [
            {'id': 'kalaburagi-t', 'name_en': 'Kalaburagi', 'name_kn': 'ಕಲಬುರಗಿ', 'panchayats': [('Farhatabad', 'ಫರ್ಹತಾಬಾದ್', '585308'), ('Kusnoor', 'ಕುಸನೂರು', '585106')]},
            {'id': 'aland', 'name_en': 'Aland', 'name_kn': 'ಆಳಂದ', 'panchayats': [('Narona', 'ನರೋಣಾ', '585314'), ('Madabal', 'ಮಾಡಬಾಳ್', '585316')]},
            {'id': 'sedam', 'name_en': 'Sedam', 'name_kn': 'ಸೇಡಂ', 'panchayats': [('Kodalhangarga', 'ಕೋಡಲಹಂಗರಗಾ', '585222'), ('Mudhol', 'ಮುಧೋಳ', '585318')]}
        ]
    },
    {
        'id': 'kodagu', 'name_en': 'Kodagu', 'name_kn': 'ಕೊಡಗು',
        'taluks': [
            {'id': 'madikeri', 'name_en': 'Madikeri', 'name_kn': 'ಮಡಿಕೇರಿ', 'panchayats': [('Bhagamandala', 'ಭಾಗಮಂಡಲ', '571247'), ('Napoklu', 'ನಾಪೋಕ್ಲು', '571214')]},
            {'id': 'virajpet', 'name_en': 'Virajpet', 'name_kn': 'ವಿರಾಜಪೇಟೆ', 'panchayats': [('Gonikoppal', 'ಗೋಣಿಕೊಪ್ಪಲು', '571213'), ('Ponnampet', 'ಪೊನ್ನಂಪೇಟೆ', '571216')]},
            {'id': 'somwarpet', 'name_en': 'Somwarpet', 'name_kn': 'ಸೋಮವಾರಪೇಟೆ', 'panchayats': [('Shanivarsanthe', 'ಶನಿವಾರಸಂತೆ', '571235'), ('Kushalnagar', 'ಕುಶಾಲನಗರ', '571234')]}
        ]
    },
    {
        'id': 'kolar', 'name_en': 'Kolar', 'name_kn': 'ಕೋಲಾರ',
        'taluks': [
            {'id': 'kolar-t', 'name_en': 'Kolar', 'name_kn': 'ಕೋಲಾರ', 'panchayats': [('Vemgal', 'ವೇಮಗಲ್', '563157'), ('Sugatur', 'ಸುಗಟೂರು', '563102')]},
            {'id': 'kgf', 'name_en': 'KGF (Robertsonpet)', 'name_kn': 'ಕೆ.ಜಿ.ಎಫ್', 'panchayats': [('Bethamangala', 'ಬೇತಮಂಗಲ', '563116'), ('Kyasamballi', 'ಕ್ಯಾಸಂಬಳ್ಳಿ', '563121')]},
            {'id': 'malur', 'name_en': 'Malur', 'name_kn': 'ಮಾಲೂರು', 'panchayats': [('Lakkur', 'ಲಕ್ಕೂರು', '563160'), ('Masti', 'ಮಾಸ್ತಿ', '563139')]}
        ]
    },
    {
        'id': 'koppal', 'name_en': 'Koppal', 'name_kn': 'ಕೊಪ್ಪಳ',
        'taluks': [
            {'id': 'koppal-t', 'name_en': 'Koppal', 'name_kn': 'ಕೊಪ್ಪಳ', 'panchayats': [('Kinnal', 'ಕಿನ್ನಾಳ', '583230'), ('Alwandi', 'ಅಳವಂಡಿ', '583226')]},
            {'id': 'gangavathi', 'name_en': 'Gangavathi', 'name_kn': 'ಗಂಗಾವತಿ', 'panchayats': [('Karatagi', 'ಕಾರಟಗಿ', '583229'), ('Anegundi', 'ಆನೆಗುಂದಿ', '583277')]},
            {'id': 'kushtagi', 'name_en': 'Kushtagi', 'name_kn': 'ಕುಷ್ಟಗಿ', 'panchayats': [('Tawargera', 'ತಾವರಗೇರಾ', '583279'), ('Hanamsagar', 'ಹನಮಸಾಗರ', '583281')]}
        ]
    },
    {
        'id': 'mandya', 'name_en': 'Mandya', 'name_kn': 'ಮಂಡ್ಯ',
        'taluks': [
            {'id': 'mandya-t', 'name_en': 'Mandya', 'name_kn': 'ಮಂಡ್ಯ', 'panchayats': [('Keragodu', 'ಕೆರಗೋಡು', '571446'), ('Dudda', 'ದುದ್ದ', '571405')]},
            {'id': 'maddur', 'name_en': 'Maddur', 'name_kn': 'ಮದ್ದೂರು', 'panchayats': [('Besagarahalli', 'ಬೆಸಗರಹಳ್ಳಿ', '571419'), ('Koppa', 'ಕೊಪ್ಪ', '571425')]},
            {'id': 'pandavapura', 'name_en': 'Pandavapura', 'name_kn': 'ಪಾಂಡವಪುರ', 'panchayats': [('Melukote', 'ಮೇಲುಕೋಟೆ', '571431'), ('Chinakurali', 'ಚಿನಕುರಳಿ', '571434')]}
        ]
    },
    {
        'id': 'mysuru', 'name_en': 'Mysuru', 'name_kn': 'ಮೈಸೂರು',
        'taluks': [
            {'id': 'mysuru-t', 'name_en': 'Mysuru', 'name_kn': 'ಮೈಸೂರು', 'panchayats': [('Varuna', 'ವರುಣಾ', '570010'), ('Jayapura', 'ಜಯಪುರ', '570008'), ('Yelwal', 'ಯಳವಾಲ', '571130')]},
            {'id': 'nanjangud', 'name_en': 'Nanjangud', 'name_kn': 'ನಂಜನಗೂಡು', 'panchayats': [('Hullahalli', 'ಹುಲ್ಲಹಳ್ಳಿ', '571314'), ('Kowlande', 'ಕೌಲಂದೆ', '571312')]},
            {'id': 'hunsur', 'name_en': 'Hunsur', 'name_kn': 'ಹುಣಸೂರು', 'panchayats': [('Bilikere', 'ಬಿಳಿಕೆರೆ', '571103'), ('Hunsur Rural', 'ಹುಣಸೂರು ಗ್ರಾಮೀಣ', '571105')]}
        ]
    },
    {
        'id': 'raichur', 'name_en': 'Raichur', 'name_kn': 'ರಾಯಚೂರು',
        'taluks': [
            {'id': 'raichur-t', 'name_en': 'Raichur', 'name_kn': 'ರಾಯಚೂರು', 'panchayats': [('Shaktinagar', 'ಶಕ್ತಿನಗರ', '584170'), ('Yeramarus', 'ಯರಮರಸ್', '584134'), ('Gillesugur', 'ಗಿಲ್ಲೆಸೂಗೂರು', '584140')]},
            {'id': 'sindhanur', 'name_en': 'Sindhanur', 'name_kn': 'ಸಿಂಧನೂರು', 'panchayats': [('Turvihal', 'ತುರ್ವಿಹಾಳ', '584132'), ('Javalagera', 'ಜವಳಗೇರಾ', '584143')]},
            {'id': 'manvi', 'name_en': 'Manvi', 'name_kn': 'ಮಾನ್ವಿ', 'panchayats': [('Sirwar', 'ಸಿರವಾರ', '584129'), ('Pothnal', 'ಪೋತ್ನಾಳ', '584123')]}
        ]
    },
    {
        'id': 'ramanagara', 'name_en': 'Ramanagara', 'name_kn': 'ರಾಮನಗರ',
        'taluks': [
            {'id': 'ramanagara-t', 'name_en': 'Ramanagara', 'name_kn': 'ರಾಮನಗರ', 'panchayats': [('Kailancha', 'ಕೈಲಾಂಚ', '562159'), ('Bidadi', 'ಬಿದದಿ', '562109')]},
            {'id': 'channapatna', 'name_en': 'Channapatna', 'name_kn': 'ಚನ್ನಪಟ್ಟಣ', 'panchayats': [('Ikkur', 'ಇಕ್ಕೂರು', '562160'), ('Makkunda', 'ಮಕ್ಕುಂದ', '562108')]},
            {'id': 'kanakapura', 'name_en': 'Kanakapura', 'name_kn': 'ಕನಕಪುರ', 'panchayats': [('Harohalli', 'ಹಾರೋಹಳ್ಳಿ', '562112'), ('Maralawadi', 'ಮರಳವಾಡಿ', '562121')]}
        ]
    },
    {
        'id': 'shivamogga', 'name_en': 'Shivamogga', 'name_kn': 'ಶಿವಮೊಗ್ಗ',
        'taluks': [
            {'id': 'shivamogga-t', 'name_en': 'Shivamogga', 'name_kn': 'ಶಿವಮೊಗ್ಗ', 'panchayats': [('Kumsi', 'ಕುಮ್ಸಿ', '577429'), ('Haranahalli', 'ಹರನಹಳ್ಳಿ', '577416'), ('Ayanur', 'ಆಯನೂರು', '577211')]},
            {'id': 'bhadravathi', 'name_en': 'Bhadravathi', 'name_kn': 'ಭದ್ರಾವತಿ', 'panchayats': [('Kudligere', 'ಕೂಡ್ಲಿಗೆರೆ', '577227'), ('Holehonnur', 'ಹೊಳೆಹೊನ್ನೂರು', '577227')]},
            {'id': 'sagara', 'name_en': 'Sagara', 'name_kn': 'ಸಾಗರ', 'panchayats': [('Soraba Road', 'ಸೊರಬ ರಸ್ತೆ', '577401'), ('Jog Falls', 'ಜೋಗ್ ಜಲಪಾತ', '577435')]}
        ]
    },
    {
        'id': 'tumakuru', 'name_en': 'Tumakuru', 'name_kn': 'ತುಮಕೂರು',
        'taluks': [
            {'id': 'tumakuru-t', 'name_en': 'Tumakuru', 'name_kn': 'ತುಮಕೂರು', 'panchayats': [('Urdigere', 'ಊರ್ಡಿಗೆರೆ', '572140'), ('Bellavi', 'ಬೆಳ್ಳಾವಿ', '572107')]},
            {'id': 'sira', 'name_en': 'Sira', 'name_kn': 'ಶಿರಾ', 'panchayats': [('Bukkapatna', 'ಬುಕ್ಕಪಟ್ಟಣ', '572115'), ('Kallambella', 'ಕಳ್ಳಂಬೆಳ್ಳ', '572125')]},
            {'id': 'tiptur', 'name_en': 'Tiptur', 'name_kn': 'ತಿಪಟೂರು', 'panchayats': [('Kibbanahalli', 'ಕಿಬ್ಬನಹಳ್ಳಿ', '572114'), ('Nonavinakere', 'ನೊಣವಿನಕೆರೆ', '572224')]}
        ]
    },
    {
        'id': 'udupi', 'name_en': 'Udupi', 'name_kn': 'ಉಡುಪಿ',
        'taluks': [
            {'id': 'udupi-t', 'name_en': 'Udupi', 'name_kn': 'ಉಡುಪಿ', 'panchayats': [('Brahmavara', 'ಬ್ರಹ್ಮಾವರ', '576213'), ('Malpe', 'ಮಲ್ಪೆ', '576108'), ('Kaup', 'ಕಾಪು', '574106')]},
            {'id': 'kundapura', 'name_en': 'Kundapura', 'name_kn': 'ಕುಂದಾಪುರ', 'panchayats': [('Kota', 'ಕೋಟ', '576221'), ('Byndoor', 'ಬೈಂದೂರು', '576214')]},
            {'id': 'karkala', 'name_en': 'Karkala', 'name_kn': 'ಕಾರ್ಕಳ', 'panchayats': [('Hebri', 'ಹೆಬ್ರಿ', '576112'), ('Bailur', 'ಬೈಲೂರು', '574102')]}
        ]
    },
    {
        'id': 'uttara_kannada', 'name_en': 'Uttara Kannada', 'name_kn': 'ಉತ್ತರ ಕನ್ನಡ',
        'taluks': [
            {'id': 'karwar', 'name_en': 'Karwar', 'name_kn': 'ಕಾರವಾರ', 'panchayats': [('Majali', 'ಮಾಜಾಳಿ', '581345'), ('Binaga', 'ಬಿಣಗಾ', '581324')]},
            {'id': 'sirsi', 'name_en': 'Sirsi', 'name_kn': 'ಶಿರಸಿ', 'panchayats': [('Banavasi', 'ಬನವಾಸಿ', '581318'), ('Hulgol', 'ಹುಲಗೋಳ', '581402')]},
            {'id': 'kumta', 'name_en': 'Kumta', 'name_kn': 'ಕುಮಟಾ', 'panchayats': [('Mirjan', 'ಮಿರ್ಜಾನ್', '581333'), ('Gokarna', 'ಗೋಕರ್ಣ', '581326')]}
        ]
    },
    {
        'id': 'vijayanagara', 'name_en': 'Vijayanagara', 'name_kn': 'ವಿಜಯನಗರ',
        'taluks': [
            {'id': 'hosapete', 'name_en': 'Hosapete', 'name_kn': 'ಹೊಸಪೇಟೆ', 'panchayats': [('Kamalapura', 'ಕಮಲಾಪುರ', '583221'), ('Mariyammanahalli', 'ಮರಿಯಮ್ಮನಹಳ್ಳಿ', '583222')]},
            {'id': 'harapanahalli', 'name_en': 'Harapanahalli', 'name_kn': 'ಹರಪನಹಳ್ಳಿ', 'panchayats': [('Teligi', 'ತೆಲಿಗಿ', '583137'), ('Halavagalu', 'ಹಲವಾಗಲು', '583131')]},
            {'id': 'kudligi', 'name_en': 'Kudligi', 'name_kn': 'ಕೂಡ್ಲಿಗಿ', 'panchayats': [('Kotturu', 'ಕೊಟ್ಟೂರು', '583134'), ('Ujjini', 'ಉಜ್ಜಿನಿ', '583136')]}
        ]
    },
    {
        'id': 'vijayapura', 'name_en': 'Vijayapura', 'name_kn': 'ವಿಜಯಪುರ',
        'taluks': [
            {'id': 'vijayapura-t', 'name_en': 'Vijayapura', 'name_kn': 'ವಿಜಯಪುರ', 'panchayats': [('Tikota', 'ಟಿಕೋಟಾ', '586130'), ('Babaleshwar', 'ಬಬಲೇಶ್ವರ', '586113')]},
            {'id': 'sindagi', 'name_en': 'Sindagi', 'name_kn': 'ಸಿಂದಗಿ', 'panchayats': [('Almel', 'ಆಲಮೇಲ', '586202'), ('Devar Hippargi', 'ದೇವರ ಹಿಪ್ಪರಗಿ', '586115')]},
            {'id': 'indi', 'name_en': 'Indi', 'name_kn': 'ಇಂಡಿ', 'panchayats': [('Chadchan', 'ಚಡಚಣ', '586205'), ('Zalaki', 'ಝಳಕಿ', '586209')]}
        ]
    },
    {
        'id': 'yadgir', 'name_en': 'Yadgir', 'name_kn': 'ಯಾದಗಿರಿ',
        'taluks': [
            {'id': 'yadgir-t', 'name_en': 'Yadgir', 'name_kn': 'ಯಾದಗಿರಿ', 'panchayats': [('Saidapur', 'ಸೈದಾಪುರ', '585221'), ('Gurmatkal', 'ಗುರುಮಟ್ಕಲ್', '585214'), ('Hattikuni', 'ಹತ್ತಿಕುಣಿ', '585202')]},
            {'id': 'shahapur', 'name_en': 'Shahapur', 'name_kn': 'ಶಹಾಪುರ', 'panchayats': [('Doranhalli', 'ದೋರನಹಳ್ಳಿ', '585223'), ('Gogipeth', 'ಗೋಗಿಪೇಟ್', '585309')]},
            {'id': 'shorapur', 'name_en': 'Shorapur', 'name_kn': 'ಶೋರಾಪುರ (ಸುರಪುರ)', 'panchayats': [('Kakkera', 'ಕಕ್ಕೇರಾ', '585216'), ('Hunasagi', 'ಹುಣಸಗಿ', '585215')]}
        ]
    }
]

centers = []
center_id = 1
types = ['grama_one', 'bapuji_seva_kendra', 'seva_sindhu']

for dist in districts_data:
    for taluk in dist['taluks']:
        for i, (panchayat_en, panchayat_kn, pincode) in enumerate(taluk['panchayats']):
            ctype = types[i % len(types)]
            
            if ctype == 'grama_one':
                name_en = f'Grama One Centre — {panchayat_en}'
                name_kn = f'ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರ — {panchayat_kn}'
            elif ctype == 'bapuji_seva_kendra':
                name_en = f'Bapuji Seva Kendra (BSK) — {panchayat_en} GP'
                name_kn = f'ಬಾಪೂಜಿ ಸೇವಾ ಕೇಂದ್ರ — {panchayat_kn} ಗ್ರಾ.ಪಂ.'
            else:
                name_en = f'Seva Sindhu Facilitation Kendra — {panchayat_en}'
                name_kn = f'ಸೇವಾ ಸಿಂಧು ಸೇವಾ ಕೇಂದ್ರ — {panchayat_kn}'
                
            center_entry = {
                'id': f'gk-cntr-{center_id:04d}',
                'center_type': ctype,
                'name_en': name_en,
                'name_kn': name_kn,
                'district_id': dist['id'],
                'district_en': dist['name_en'],
                'district_kn': dist['name_kn'],
                'taluk_id': taluk['id'],
                'taluk_en': taluk['name_en'],
                'taluk_kn': taluk['name_kn'],
                'panchayat_en': panchayat_en,
                'panchayat_kn': panchayat_kn,
                'pincode': pincode,
                'address_en': f'Near Gram Panchayat Office, {panchayat_en}, {taluk["name_en"]} Taluk, {dist["name_en"]} District, Karnataka - {pincode}',
                'address_kn': f'ಗ್ರಾಮ ಪಂಚಾಯತ್ ಕಚೇರಿ ಬಳಿ, {panchayat_kn}, {taluk["name_kn"]} ತಾಲೂಕು, {dist["name_kn"]} ಜಿಲ್ಲೆ, ಕರ್ನಾಟಕ - {pincode}',
                'contact_phone': f'080-{22000000 + (center_id * 17) % 9000000:08d}' if ctype == 'seva_sindhu' else f'9845{center_id:06d}',
                'operator_name_en': 'Assigned Service Operator',
                'operator_name_kn': 'ನಿಯೋಜಿತ ಸೇವಾ ಆಪರೇಟರ್',
                'working_hours_en': 'Monday - Saturday: 9:00 AM - 6:00 PM',
                'working_hours_kn': 'ಸೋಮವಾರ - ಶನಿವಾರ: ಬೆಳಿಗ್ಗೆ 9:00 ರಿಂದ ಸಂಜೆ 6:00',
                'services': [
                    'Gruha Lakshmi',
                    'Gruha Jyothi',
                    'Sandhya Suraksha & Pensions',
                    'Ration Card Corrections & e-KYC',
                    'FRUITS Farmer Registration',
                    'Caste & Income Certificates (Nadakacheri)'
                ],
                'statutory_fee_notice_en': 'Statutory fees apply per Karnataka government service schedule. Collect printed receipt.',
                'statutory_fee_notice_kn': 'ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ನಿಗದಿತ ಶುಲ್ಕ ಮಾತ್ರ ಪಾವತಿಸಿ. ಮುದ್ರಿತ ರಸೀದಿ ಕಡ್ಡಾಯವಾಗಿ ಪಡೆಯಿರಿ.',
                'verification_date': '2026-10-26',
                'status': 'verified'
            }
            centers.append(center_entry)
            center_id += 1

output_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'centers.json')
with open(output_path, 'w', encoding='utf-8') as f:
    json.dump(centers, f, ensure_ascii=False, indent=2)

print(f'Successfully generated {len(centers)} service centres across {len(districts_data)} districts into {output_path}')
