// The Reviews tab: average, "Write a review" (sign-in first), the form, and
// the list with verified-buyer and your-review marks.
import { timeAgo } from "@ishavya/shared-hooks/useReviews";
import { Stars } from "@/components/site/Stars";
import { RATING_WORDS, type ReviewForm, type ReviewState } from "@/features/product";

export function Reviews({ state, form }: { state: ReviewState; form: ReviewForm }) {
  const { reviews, summary, myReview, loading, saving, error } = state;
  return (
    <div className="rv-wrap" id="reviews">
      <div className="rv-sum">
        {summary.count > 0 ? (
          <>
            <div className="big">{summary.average.toFixed(1)}<i>★</i></div>
            <div>
              <div style={{ fontSize: 18 }}><Stars value={summary.average} /></div>
              <span className="muted">{summary.count.toLocaleString("en-IN")} {summary.count === 1 ? "review" : "reviews"}</span>
            </div>
          </>
        ) : (
          <div><b>No reviews yet.</b> <span className="muted">Bought this? Be the first to share how it was.</span></div>
        )}
        {!form.open && (
          <button className="btn btn-light btn-sm" type="button" onClick={form.start}>
            {form.editing ? "Edit your review" : "Write a review"}
          </button>
        )}
      </div>

      {form.thanks && <p className="ok" role="status" style={{ marginBottom: 12 }}>Thank you, your review is posted.</p>}

      {form.open && (
        <form className="rv-form" noValidate onSubmit={form.onSubmit}>
          <h4>{form.editing ? "Edit your review" : "Share your experience"}</h4>
          <div className="field">
            <label>Your rating</label>
            <div className="star-pick" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" role="radio" aria-checked={form.rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  className={n <= form.rating ? "on" : ""} onClick={() => form.setRating(n)}>★</button>
              ))}
              <span className="muted">{RATING_WORDS[form.rating]}</span>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="rName">Name <small>(optional)</small></label>
              <input className="input" id="rName" maxLength={40} autoComplete="name" value={form.name} onChange={e => form.setName(e.target.value)} placeholder="Shown with your review" />
            </div>
            <div className="field">
              <label htmlFor="rTitle">Headline <small>(optional)</small></label>
              <input className="input" id="rTitle" maxLength={80} value={form.title} onChange={e => form.setTitle(e.target.value)} placeholder="Sum it up in a few words" />
            </div>
            <div className="field full">
              <label htmlFor="rText">Your review <small>(optional)</small></label>
              <textarea id="rText" maxLength={1000} value={form.body} onChange={e => form.setBody(e.target.value)} placeholder="What did you like? How was the quality, packing and delivery?" />
            </div>
          </div>
          {(form.error || error) && <p className="rv-err" role="alert">{form.error || error}</p>}
          <div className="rv-act">
            <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Posting…" : form.editing ? "Update review" : "Post review"}</button>
            <button className="btn btn-light" type="button" onClick={form.cancel}>Cancel</button>
            {form.editing && <button className="btn btn-light" type="button" onClick={form.onDelete} disabled={saving}>Delete my review</button>}
          </div>
        </form>
      )}

      {loading && !reviews.length ? (
        <p className="muted">Loading reviews…</p>
      ) : (
        reviews.map(r => {
          const mine = myReview?.id === r.id;
          return (
            <div key={r.id} className={mine ? "rv-item mine" : "rv-item"}>
              <div className="rv-top">
                <span>
                  <b>{r.name}</b>
                  {r.city && <> · {r.city}</>}
                  {r.verified && <> · <span className="ok">Verified buyer</span></>}
                  {mine && <> <span className="pill">Your review</span></>}
                </span>
                <span className="muted">{timeAgo(r.createdAt)}</span>
              </div>
              <div style={{ fontSize: 14, marginTop: 4 }}><Stars value={r.rating} /></div>
              {r.title && <h5>{r.title}</h5>}
              {r.body && <p>{r.body}</p>}
            </div>
          );
        })
      )}
    </div>
  );
}
