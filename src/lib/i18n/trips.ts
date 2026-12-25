// Copy for trips and booking: trip page, ask for a seat, checkout, confirmed screen, My trips.
export const en: Record<string, string> = {
  // plurals and small fixes
  seat_left_1: '1 seat left', seats_left: '{n} seats left', women_left_1: '1 women’s seat', only_left: 'Only {n} seats left', only_left_1: 'Only 1 seat left',
  tp_day_trip: 'Day trip', tp_nights: '{n} nights', tp_night_1: '1 night', tp_days: '{n} days', tp_day_1: '1 day',
  c_other: 'other', c_others: 'others', tp_travelling: 'travelling', tp_travelling_1: 'traveller so far',

  tt_leaves_h: 'Leaves in {h}h {m}m',
  tc_today: 'Leaves today', tc_tomorrow: 'Leaves tomorrow', tc_in_days: 'Leaves in {n} days',
  done_ok: 'Done',
  tp_missing: 'This trip is not available any more.', tp_host_badge: 'Verified host',
  // trip page
  tp_glance: 'At a glance', tp_group: 'Group of {n}', tp_pickups: '{n} pickup points', tp_pickup_1: '1 pickup point',
  tp_about: 'About this trip', tp_more: 'Read more', tp_less: 'Show less',
  tp_early_left: 'Early bird price for {n} more seats', tp_early_left_1: 'Early bird price for 1 more seat',
  tp_fee_note: '+ flat platform fee', tp_ask_free: 'No payment now',
  tp_hold_left: 'Pay within {time}', tp_pay: 'Pay {amount}',
  tp_status_requested: 'Request sent. The host will reply soon.', tp_status_confirmed: 'You are going on this trip.',
  tp_trust_title: 'Booked safely with Sanchaari', tp_trust_1: 'You pay only after the host says yes.', tp_trust_2: 'Your money stays with Sanchaari until the trip starts.', tp_trust_3: 'If the host cancels, you get every rupee back.',
  tp_cancel_held: 'Cancelling gives your seat back to the group. Any refund follows the cancellation policy of this trip.',

  // ask sheet
  as_how: 'How booking works', as_step_1: 'You ask for a seat with a short note.', as_step_2: 'The host reads it and says yes.', as_step_3: 'You pay within the hold time to lock your seat.',
  as_women: 'This trip keeps {n} seats for women. If you are a woman, one of these may be given to you.',
  as_chip_1: 'First solo trip, excited to meet the group.', as_chip_2: 'I travel light and love early starts.', as_chip_3: 'Coming for the treks and the food.',
  as_suggest: 'Need a start? Tap one', as_send: 'Send request', as_nothing_now: 'Nothing is charged now.',

  // checkout
  co_hold: 'Seat held for you', co_hold_low: 'Hurry, your hold ends soon', co_hold_end: 'Pay before the timer runs out, or the seat goes back to the group.',
  co_per_seat: 'Flat, per seat', co_trip_price_sub: 'Paid to the host after the trip starts', co_you_pay: 'You pay',
  co_safe_title: 'Why this is safe', co_policy: 'Cancellation policy', co_secure: 'Test payment, no card needed', co_not_found: 'We could not find this booking.',

  // confirmed
  ok_title: 'You are in!', ok_sub: 'Your seat on {trip} is confirmed.', ok_ticket: 'Boarding pass', ok_ref: 'Booking ref', ok_dates: 'Dates', ok_pickup: 'Pickup', ok_from: 'From', ok_to: 'To',
  ok_calendar: 'Add to calendar', ok_share: 'Tell a friend', ok_test: 'Test booking',

  // my trips
  mt_next: 'Your next trip', mt_pay_title: 'Pay to lock your seat', mt_pay_sub: 'The host said yes. Pay within {time} to keep it.',
  mt_empty_upcoming: 'Nothing booked yet. Find a group that is leaving soon and ask for a seat.',
  mt_empty_requested: 'No requests waiting. When you ask for a seat, it shows here until the host replies.',
  mt_empty_past: 'Your finished trips and their stamps will show here.',
  mt_empty_listed: 'You have not listed a trip. Host one and travellers will ask to join you.',
  mt_new_reqs: '{n} new requests', mt_new_req_1: '1 new request', mt_status_draft: 'Draft', mt_status_published: 'Live', mt_status_cancelled: 'Cancelled', mt_status_completed: 'Completed',
  mt_find: 'Find a trip', mt_stamps: '{n} stamps', mt_stamp_1: '1 stamp',
  sv_empty: 'Nothing saved yet. Tap the bookmark on any post to keep it here.', sv_browse: 'Browse posts',
}

export const hi: Record<string, string> = {
  seat_left_1: '1 सीट बाकी', seats_left: '{n} सीटें बाकी', women_left_1: 'महिलाओं की 1 सीट', only_left: 'बस {n} सीटें बाकी', only_left_1: 'बस 1 सीट बाकी',
  tp_day_trip: 'एक दिन की यात्रा', tp_nights: '{n} रातें', tp_night_1: '1 रात', tp_days: '{n} दिन', tp_day_1: '1 दिन',
  c_other: 'अन्य', c_others: 'अन्य', tp_travelling: 'यात्री', tp_travelling_1: 'यात्री अब तक',

  tt_leaves_h: '{h}घं {m}मि में रवाना',
  tc_today: 'आज रवाना', tc_tomorrow: 'कल रवाना', tc_in_days: '{n} दिन में रवाना',
  done_ok: 'ठीक है',
  tp_missing: 'यह यात्रा अब उपलब्ध नहीं है।', tp_host_badge: 'सत्यापित होस्ट',
  tp_glance: 'एक नज़र में', tp_group: '{n} लोगों का ग्रुप', tp_pickups: '{n} पिकअप पॉइंट', tp_pickup_1: '1 पिकअप पॉइंट',
  tp_about: 'इस यात्रा के बारे में', tp_more: 'और पढ़ें', tp_less: 'कम दिखाएँ',
  tp_early_left: 'अर्ली बर्ड कीमत {n} और सीटों के लिए', tp_early_left_1: 'अर्ली बर्ड कीमत 1 और सीट के लिए',
  tp_fee_note: '+ तय प्लेटफ़ॉर्म फ़ीस', tp_ask_free: 'अभी कोई भुगतान नहीं',
  tp_hold_left: '{time} में भुगतान करें', tp_pay: '{amount} भुगतान करें',
  tp_status_requested: 'अनुरोध भेज दिया। होस्ट जल्द जवाब देंगे।', tp_status_confirmed: 'आप इस यात्रा पर जा रहे हैं।',
  tp_trust_title: 'संचारी के साथ सुरक्षित बुकिंग', tp_trust_1: 'होस्ट के हाँ कहने के बाद ही भुगतान करें।', tp_trust_2: 'यात्रा शुरू होने तक आपका पैसा संचारी के पास रहता है।', tp_trust_3: 'होस्ट रद्द करें तो पूरा पैसा वापस।',
  tp_cancel_held: 'रद्द करने पर आपकी सीट ग्रुप को वापस मिल जाती है। रिफ़ंड इस यात्रा की रद्द करने की नीति के हिसाब से होगा।',

  as_how: 'बुकिंग कैसे होती है', as_step_1: 'आप एक छोटे नोट के साथ सीट माँगते हैं।', as_step_2: 'होस्ट उसे पढ़कर हाँ कहते हैं।', as_step_3: 'सीट पक्की करने के लिए होल्ड समय में भुगतान करें।',
  as_women: 'इस यात्रा में {n} सीटें महिलाओं के लिए रखी हैं। अगर आप महिला हैं, तो इनमें से एक आपको मिल सकती है।',
  as_chip_1: 'पहली अकेली यात्रा, ग्रुप से मिलने को उत्सुक हूँ।', as_chip_2: 'कम सामान, और सुबह जल्दी निकलना पसंद।', as_chip_3: 'ट्रेक और खाने के लिए उत्सुक।',
  as_suggest: 'शुरुआत चाहिए? एक चुनें', as_send: 'अनुरोध भेजें', as_nothing_now: 'अभी कुछ नहीं कटता।',

  co_hold: 'सीट आपके लिए रखी है', co_hold_low: 'जल्दी करें, होल्ड खत्म होने वाली है', co_hold_end: 'टाइमर खत्म होने से पहले भुगतान करें, नहीं तो सीट ग्रुप को वापस चली जाएगी।',
  co_per_seat: 'तय, हर सीट पर', co_trip_price_sub: 'यात्रा शुरू होने के बाद होस्ट को मिलता है', co_you_pay: 'आप भुगतान करेंगे',
  co_safe_title: 'यह सुरक्षित क्यों है', co_policy: 'रद्द करने की नीति', co_secure: 'टेस्ट भुगतान, कार्ड की ज़रूरत नहीं', co_not_found: 'यह बुकिंग नहीं मिली।',

  ok_title: 'आप ग्रुप में हैं!', ok_sub: '{trip} पर आपकी सीट पक्की है।', ok_ticket: 'बोर्डिंग पास', ok_ref: 'बुकिंग नंबर', ok_dates: 'तारीखें', ok_pickup: 'पिकअप', ok_from: 'से', ok_to: 'तक',
  ok_calendar: 'कैलेंडर में जोड़ें', ok_share: 'दोस्त को बताएँ', ok_test: 'टेस्ट बुकिंग',

  mt_next: 'आपकी अगली यात्रा', mt_pay_title: 'सीट पक्की करने के लिए भुगतान करें', mt_pay_sub: 'होस्ट ने हाँ कहा। सीट रखने के लिए {time} में भुगतान करें।',
  mt_empty_upcoming: 'अभी कुछ बुक नहीं है। जल्द निकलने वाला ग्रुप ढूँढें और सीट माँगें।',
  mt_empty_requested: 'कोई अनुरोध बाकी नहीं। सीट माँगने पर वह होस्ट के जवाब तक यहाँ दिखेगा।',
  mt_empty_past: 'आपकी पूरी हुई यात्राएँ और उनके स्टैम्प यहाँ दिखेंगे।',
  mt_empty_listed: 'आपने कोई यात्रा नहीं बनाई। एक होस्ट करें, यात्री आपके साथ जुड़ने को कहेंगे।',
  mt_new_reqs: '{n} नए अनुरोध', mt_new_req_1: '1 नया अनुरोध', mt_status_draft: 'ड्राफ़्ट', mt_status_published: 'लाइव', mt_status_cancelled: 'रद्द', mt_status_completed: 'पूरी',
  mt_find: 'यात्रा खोजें', mt_stamps: '{n} स्टैम्प', mt_stamp_1: '1 स्टैम्प',
  sv_empty: 'अभी कुछ सेव नहीं है। किसी पोस्ट पर बुकमार्क दबाएँ, वह यहाँ आ जाएगी।', sv_browse: 'पोस्ट देखें',
}
