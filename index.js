require("dotenv").config();
const { MongoClient, ObjectId } = require("mongodb");

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("Missing MONGODB_URI in .env");
  process.exit(1);
}

const client = new MongoClient(uri);

async function run() {
  try {
    await client.connect();

    const db = client.db("sample_mflix");
    const movies = db.collection("movies");
    const users = db.collection("users");
    const comments = db.collection("comments");

    console.log("Connected to MongoDB Atlas");

    // CREATE
    console.log("\nCREATE 1: Insert a new user");
    const newUser = {
      name: "Sten Test User",
      email: "sten.test@example.com",
    };

    const insertedUser = await users.insertOne(newUser);
    console.log(insertedUser);

    // READ 1
    console.log("\nREAD 1: Movies directed by Christopher Nolan");
    const nolanMovies = await movies
      .find({ directors: "Christopher Nolan" })
      .project({ title: 1, year: 1, directors: 1 })
      .toArray();
    console.log(nolanMovies);

    // READ 2
    console.log('\nREAD 2: Action movies sorted by year descending');
    const actionMovies = await movies
      .find({ genres: "Action" })
      .sort({ year: -1 })
      .project({ title: 1, year: 1, genres: 1 })
      .limit(10)
      .toArray();
    console.log(actionMovies);

    // READ 3
    console.log("\nREAD 3: IMDb rating greater than 8, title and IMDb only");
    const highlyRated = await movies
      .find({ "imdb.rating": { $gt: 8 } })
      .project({ _id: 0, title: 1, imdb: 1 })
      .limit(10)
      .toArray();
    console.log(highlyRated);

    // READ 4
    console.log('\nREAD 4: Movies starring both Tom Hanks and Tim Allen');
    const hanksAndAllen = await movies
      .find({ cast: { $all: ["Tom Hanks", "Tim Allen"] } })
      .project({ title: 1, cast: 1 })
      .toArray();
    console.log(hanksAndAllen);

    // READ 5
    console.log('\nREAD 5: Movies starring both and only Tom Hanks and Tim Allen');
    const onlyHanksAndAllen = await movies
      .find({
        cast: { $all: ["Tom Hanks", "Tim Allen"], $size: 2 },
      })
      .project({ title: 1, cast: 1 })
      .toArray();
    console.log(onlyHanksAndAllen);

    // READ 6
    console.log("\nREAD 6: Comedy movies directed by Steven Spielberg");
    const spielbergComedies = await movies
      .find({
        genres: "Comedy",
        directors: "Steven Spielberg",
      })
      .project({ title: 1, year: 1, genres: 1, directors: 1 })
      .toArray();
    console.log(spielbergComedies);

    // UPDATE 1
    console.log('\nUPDATE 1: Add available_on "Sflix" to The Matrix');
    const updateMatrixAvailable = await movies.updateOne(
      { title: "The Matrix" },
      { $set: { available_on: "Sflix" } }
    );
    console.log(updateMatrixAvailable);

    // UPDATE 2
    console.log('\nUPDATE 2: Increment metacritic of The Matrix by 1');
    const updateMatrixMetacritic = await movies.updateOne(
      { title: "The Matrix" },
      { $inc: { metacritic: 1 } }
    );
    console.log(updateMatrixMetacritic);

    // UPDATE 3
    console.log('\nUPDATE 3: Add genre "Gen Z" to all movies from 1997');
    const update1997 = await movies.updateMany(
      { year: 1997 },
      { $addToSet: { genres: "Gen Z" } }
    );
    console.log(update1997);

    // UPDATE 4
    console.log("\nUPDATE 4: Increase IMDb rating by 1 for movies with rating less than 5");
    const updateLowRatings = await movies.updateMany(
      { "imdb.rating": { $lt: 5 } },
      { $inc: { "imdb.rating": 1 } }
    );
    console.log(updateLowRatings);

    // DELETE 1
    console.log("\nDELETE 1: Delete one comment by a specific ID");
    const oneComment = await comments.findOne({});
    if (oneComment) {
      const deleteOneComment = await comments.deleteOne({
        _id: new ObjectId(oneComment._id),
      });
      console.log(deleteOneComment);
    } else {
      console.log("No comment found to delete.");
    }

    // DELETE 2
    console.log('\nDELETE 2: Delete all comments made for "The Matrix"');
    const matrix = await movies.findOne({ title: "The Matrix" });
    if (matrix) {
      const deleteMatrixComments = await comments.deleteMany({
        movie_id: matrix._id,
      });
      console.log(deleteMatrixComments);
    } else {
      console.log("The Matrix not found.");
    }

    // DELETE 3
    console.log("\nDELETE 3: Delete all movies that do not have any genres");
    const deleteNoGenres = await movies.deleteMany({
      $or: [
        { genres: { $exists: false } },
        { genres: { $size: 0 } },
      ],
    });
    console.log(deleteNoGenres);

    // AGGREGATE 1
    console.log("\nAGGREGATE 1: Count movies released each year, earliest to latest");
    const moviesByYear = await movies
      .aggregate([
        { $match: { year: { $exists: true, $ne: null } } },
        { $group: { _id: "$year", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ])
      .toArray();
    console.log(moviesByYear);

    // AGGREGATE 2
    console.log("\nAGGREGATE 2: Average IMDb rating grouped by director, highest to lowest");
    const avgRatingByDirector = await movies
      .aggregate([
        {
          $match: {
            directors: { $exists: true, $ne: [] },
            "imdb.rating": { $exists: true, $ne: null },
          },
        },
        { $unwind: "$directors" },
        {
          $group: {
            _id: "$directors",
            averageRating: { $avg: "$imdb.rating" },
            movieCount: { $sum: 1 },
          },
        },
        { $sort: { averageRating: -1 } },
        { $limit: 20 },
      ])
      .toArray();
    console.log(avgRatingByDirector);
  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
  }
}

run();
