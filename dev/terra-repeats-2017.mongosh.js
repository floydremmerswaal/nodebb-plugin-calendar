// One-off for the Terra F forum migration (run after `./nodebb upgrade`):
//   mongosh nodebb dev/terra-repeats-2017.mongosh.js
// Three weekly events from 2017 (posts 15, 19, 63) were stored by an old plugin version
// in a format that was never read, so they always showed as single events. Now that
// they are read, give them an end date (30 June 2018, end of that academic year)
// instead of letting them repeat every week from 2017 onwards.
const endDate = Date.UTC(2018, 5, 30, 21, 59); // 30-06-2018 23:59 Europe/Amsterdam
const repeats = JSON.stringify({ every: { week: true }, endDate });

[15, 19, 63].forEach((pid) => {
  const key = `plugins:calendar:events:pid:${pid}`;
  if (!db.objects.findOne({ _key: key })) {
    print(`${pid}: no event, skipped`);
    return;
  }
  db.objects.updateOne({ _key: key }, { $set: { repeats } });
  db.objects.updateOne(
    { _key: 'plugins:calendar:events:byEnd', value: key },
    { $set: { score: endDate } }
  );
  // keep the post markup in step, or the next edit of the post resets it
  const post = db.objects.findOne({ _key: `post:${pid}` });
  const content = post.content.replace(
    /\[repeats\][^[]*\[\/repeats\]/,
    `[repeats]${repeats}[/repeats]`
  );
  db.objects.updateOne({ _key: `post:${pid}` }, { $set: { content } });
  print(`${pid}: weekly until 30-06-2018`);
});
