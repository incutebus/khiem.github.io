for (let link of document.querySelectorAll('.author-link')) {
  link.addEventListener('click', showAuthor);
}

async function showAuthor(event) {
  event.preventDefault();
  let response = await fetch(`/api/author/${event.currentTarget.dataset.authorId}`);
  let author = await response.json();

  document.querySelector('#authorName').textContent = `${author.first_name} ${author.last_name}`;
  document.querySelector('#authorPortrait').src = author.portrait;
  document.querySelector('#authorInfo').innerHTML = `
    <p><strong>Profession:</strong> ${author.profession}</p>
    <p><strong>Country:</strong> ${author.country}</p>
    <p><strong>Sex:</strong> ${author.sex === 'F' ? 'Female' : 'Male'}</p>
    <p><strong>Born:</strong> ${author.born}</p>
    <p><strong>Died:</strong> ${author.died || 'Still living'}</p>
    <p><strong>Biography:</strong> ${author.biography}</p>`;

  bootstrap.Modal.getOrCreateInstance('#authorModal').show();
}
