//! Lets `rules.js` use Brave's engine. Text is passed as a pointer and a length.

use adblock::{
    lists::{FilterSet, ParseOptions},
    Engine,
};

/// Makes room for text to pass to `page_script`.
#[no_mangle]
pub extern "C" fn allocate(length: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; length].into_boxed_slice()).cast()
}

/// Returns the rules for a page as code: pointer in the upper half, length in the lower.
///
/// # Safety
/// Each pointer must come from `allocate` with the same length, and works only once.
#[no_mangle]
pub unsafe extern "C" fn page_script(
    lists: *mut u8,
    lists_length: usize,
    scriptlets: *mut u8,
    scriptlets_length: usize,
    url: *mut u8,
    url_length: usize,
) -> u64 {
    let lists = take(lists, lists_length);
    let scriptlets = take(scriptlets, scriptlets_length);
    let url = take(url, url_length);

    let mut filters = FilterSet::new(false);
    filters.add_filter_list(lists, ParseOptions::default());
    let mut engine = Engine::new_with_filter_set(filters);
    engine.use_resources(serde_json::from_str::<Vec<_>>(&scriptlets).expect("bad scriptlets"));

    let script = engine.url_cosmetic_resources(&url).injected_script.into_boxed_str();
    let length = script.len() as u64;
    ((Box::into_raw(script).cast::<u8>() as u64) << 32) | length
}

unsafe fn take(pointer: *mut u8, length: usize) -> String {
    let bytes = Box::from_raw(std::ptr::slice_from_raw_parts_mut(pointer, length));
    String::from_utf8(bytes.into_vec()).expect("text must be UTF-8")
}
