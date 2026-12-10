// Tests run in her time zone (Pacific), whatever the computer's own zone is.
process.env.TZ = 'America/Los_Angeles';
import 'fake-indexeddb/auto';
