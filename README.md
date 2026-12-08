# Who Gets Seen?

### An Experiment in Algorithmic Visibility

**Author:** Qige Zheng  
**Student ID:** 22009219  
**Course:** MA Internet Equalities  
**Unit:** Critical Coding Practices (IU000287)  
**University:** University of the Arts London  
**Live Website:** https://yoyooooo77.github.io/who-gets-seen/prototype/
**GitHub Repository:** https://github.com/Yoyooooo77/who-gets-seen

---

## 1. Project Overview

Who Gets Seen? is an interactive digital gallery that explores how ranking algorithms influence the visibility of artists on social media.

The project contains 12 fictional artists and 12 artworks, with only six recommendation slots. Users can adjust the weights of popularity and thematic relevance to explore how different ranking rules affect which artworks are recommended.

The aim of this project is to make algorithmic decisions more visible and understandable, rather than to create a completely fair recommendation system.

This prototype uses synthetic data and does not reproduce Instagram's actual recommendation algorithm.

### Folder Structure

- `README.md` — Project overview and instructions.
- `prototype/` — Final interactive website.
  - `index.html` — Website structure and content.
  - `style.css` — Visual design and page layout.
  - `script.js` — Ranking algorithm, Canvas artworks and user interactions.
  - `artists.json` — Synthetic artist dataset.
- `design-process/` — Wireframes, flowcharts and pseudocode.
- `evidence/` — Website screenshots and testing results.
- `weekly-tasks/` — Five selected weekly coding tasks.

---

## 2. Software and Requirements

The following tools and technologies were used to develop this project:

- **Visual Studio Code** — Writing and editing code.
- **Figma** — Designing wireframes, flowcharts and pseudocode.
- **HTML** — Creating the website structure.
- **CSS** — Designing the visual appearance and layout.
- **JavaScript** — Implementing ranking algorithms and interactive functions.
- **JSON** — Storing artist and artwork data.
- **Canvas API** — Generating the twelve abstract artworks.
- **Live Server** — Running and testing the website locally.

The project requires a modern web browser, such as Google Chrome or Safari. No additional libraries, frameworks or external APIs are required.

---

## 3. Installation Setup

The prototype can be accessed directly through the GitHub Pages link at the top of this README.

To run the project locally:

1. Download and extract the project ZIP file.
2. Open the project folder in Visual Studio Code.
3. Install the Live Server extension if needed.
4. Open `prototype/index.html`.
5. Right-click and select **Open with Live Server**.
6. The website will open in the browser automatically.

All four core files (`index.html`, `style.css`, `script.js` and `artists.json`) must remain in the same folder.

The website should be opened through a local web server rather than directly from the HTML file, as JavaScript needs to load the external JSON dataset.

---

## 4. How to Interact with the Project

The website consists of five interactive sections: Home, Explore, Experiment, Insights and Evidence. Each section helps users understand a different aspect of algorithmic visibility.

### 4.1 Home

The Home page introduces the main concept of the project: "Same artists. Same artworks. Different rules."

Click **Enter the gallery** to begin exploring the prototype.

### 4.2 Explore — Default View

The Explore page simulates a social media recommendation feed.

Although there are 12 artworks in the dataset, only the six highest-ranked artworks are initially displayed.

The default ranking algorithm uses:

- 80% popularity.
- 20% thematic relevance.

This means that artworks with higher historical interactions generally have an advantage in the ranking process.

Users can interact with the following functions:

- **View all 12 artworks:** Displays the complete collection, including artworks that were not initially recommended.
- **Reveal ranking information:** Reveals the information behind each recommendation, including ranking scores, creator groups, popularity scores, relevance scores, historical interactions, impressions and content tags.
- **Change the rules:** Navigates to the Experiment page.

The purpose of this page is to demonstrate that a recommendation feed is a selected representation of a larger dataset rather than a complete collection of available content.

### 4.3 Experiment — Reworked View

The Experiment page allows users to change the ranking rules and observe how recommendation results respond to different algorithmic weights.

#### Algorithm Controls

Users can adjust the popularity weight using a slider between 0% and 100%, in increments of 5%.

The relevance weight automatically changes so that the combined weight always equals 100%.

Three preset ranking models are available:

| Ranking Model | Popularity | Relevance |
|---|---:|---:|
| Default | 80% | 20% |
| Equal Weights | 50% | 50% |
| Reworked | 20% | 80% |

Users can also explore two extreme settings:

- **100:0** — Ranking based entirely on historical popularity.
- **0:100** — Ranking based entirely on thematic relevance.

Click **Reset Experiment** to return to the initial 20:80 setting.

#### Updated Recommendations

Whenever the ranking weights change, the system recalculates the scores of all 12 artworks and displays the six highest-ranked artworks.

Users can observe:

- Which artists move higher or lower in the ranking.
- Which artworks gain recommendation slots.
- Which artworks lose recommendation slots.
- How the representation of different creator groups changes.

The original dataset, artworks, curatorial theme and number of recommendation slots remain unchanged.

This allows users to compare different ranking rules under the same experimental conditions.

The purpose of this page is to make algorithmic decisions visible and adjustable instead of allowing users to passively accept recommendations.

### 4.4 Insights — Visibility Comparison

The Insights page compares the default ranking model with the current experimental model.

The results are presented through percentage statistics, distribution charts and a ranking table.

#### Emerging Artist Representation

The percentage of emerging artists occupying recommendation slots is calculated using:

Emerging Artist Representation = (Emerging Artists Recommended / 6) × 100

Under the initial experimental settings, emerging artist representation changes from 0% in the default view to 50% in the reworked view.

#### Creator Group Distribution

The distribution charts compare how the six recommendation slots are allocated across three creator groups.

| Creator Group | Default 80:20 | Reworked 20:80 |
|---|---:|---:|
| Established | 4 | 2 |
| Developing | 2 | 1 |
| Emerging | 0 | 3 |
| Total | 6 | 6 |

These results demonstrate how changing ranking weights can redistribute recommendation opportunities within the synthetic dataset.

#### Ranking Changes

The ranking table displays all 12 artists and compares their original and current ranking positions.

The table also indicates whether an artist has:

- **Gained:** Entered the top six recommendation slots.
- **Lost:** Left the top six recommendation slots.
- **Retained:** Remained within the top six.
- **Outside:** Remained outside the top six.

The Insights page updates according to the user's current settings on the Experiment page.

These changes represent simulated recommendation opportunities rather than actual social media impressions.

### 4.5 Evidence

The Evidence page provides the research and methodological background of the project.

It includes:

- Research question.
- Instagram and platform context.
- Data definitions and ranking methods.
- Critical framework.
- Testing and limitations.
- References.

Users can expand the information sections to understand the reasoning behind the prototype.

The page also allows users to download:

- The original synthetic dataset in JSON format.
- The calculated ranking results in CSV format.

This makes the experimental process more transparent and allows users to examine the data behind the visual results.

### 4.6 How the Ranking Algorithm Works

The ranking algorithm uses two main factors: popularity and thematic relevance.

#### Step 1: Calculate Popularity

Popularity is calculated using historical interactions.

Each artwork's interaction count is divided by the highest interaction count in the dataset and multiplied by 100.

Popularity = (Interactions / Maximum Interactions) × 100

This converts historical interaction counts into scores between 0 and 100.

A higher popularity score indicates a higher number of accumulated interactions. It does not indicate higher artistic quality.

#### Step 2: Calculate Thematic Relevance

The fixed curatorial theme is **Urban Memory**, represented by three content tags:

- Architecture
- Archive
- Street

Each artwork contains three content tags.

Relevance is calculated according to the number of tags matching the curatorial theme.

Relevance = (Matching Tags / Total Artwork Tags) × 100

For example, an artwork matching all three theme tags receives a relevance score of 100.

#### Step 3: Calculate the Final Ranking Score

The popularity and relevance scores are combined using the following formula:

Score = P × w + R × (1 - w)

Where:

- `P` represents the popularity score.
- `R` represents the relevance score.
- `w` represents the popularity weight between 0 and 1.
- `1 - w` represents the relevance weight.

For the default ranking model:

Score = 0.8P + 0.2R

For the initial reworked ranking model:

Score = 0.2P + 0.8R

#### Step 4: Rank and Select Artworks

The system sorts all 12 artworks from the highest to the lowest final score.

If two artworks receive the same score, the artwork with the lower numerical ID is ranked first.

Only the six highest-ranked artworks occupy the recommendation slots.

#### Step 5: Compare and Display Results

The system compares the current ranking with the default ranking and updates:

- Recommended artworks.
- Individual ranking changes.
- Recommendation slots gained or lost.
- Creator group distribution.
- Emerging artist representation.

These results are updated automatically whenever the user changes the ranking weights.

### 4.7 Example of Algorithmic Change

Ada Vale and Juno Park demonstrate how different ranking rules can produce different outcomes.

| Metric | Ada Vale | Juno Park |
|---|---:|---:|
| Creator Group | Established | Emerging |
| Historical Interactions | 980 | 430 |
| Popularity Score | 100.00 | 43.88 |
| Relevance Score | 33.33 | 100.00 |
| Default Ranking Score | 86.67 | 55.10 |
| Reworked Ranking Score | 46.67 | 88.78 |

Under the default ranking model, Ada Vale receives a higher score because the algorithm prioritises historical popularity.

Under the reworked ranking model, Juno Park receives a higher score because the algorithm places greater importance on thematic relevance.

Neither the artworks nor the original data have changed. The difference is produced by the ranking rules.

The purpose of this experiment is not to identify a universally fair algorithm, but to demonstrate how computational decisions can influence the distribution of visibility.

---

## 5. Data Storage

All artist and artwork data is stored in `artists.json`. The dataset contains 12 fictional artists, divided equally into three creator groups:

- **Established:** 4 artists with higher initial visibility.
- **Developing:** 4 artists with medium initial visibility.
- **Emerging:** 4 artists with lower initial visibility.

### 5.1 Data Structure

Each artist record contains eight fields:

| Field | Data Type | Description |
|---|---|---|
| `id` | Number | Unique identification number. |
| `artist` | String | Name of the fictional artist. |
| `title` | String | Title of the artwork. |
| `creator_group` | String | Artist group classification. |
| `interactions` | Number | Historical interaction count. |
| `impressions` | Number | Historical impression count. |
| `tags` | Array | Three content tags describing the artwork. |
| `art` | Number | Index used to generate the Canvas artwork. |

### 5.2 Example Data Record

The following example shows how an artwork is stored in the JSON dataset:

```json
{
  "id": 1,
  "artist": "Ada Vale",
  "title": "Estate at Noon",
  "creator_group": "Established",
  "interactions": 980,
  "impressions": 9600,
  "tags": ["architecture", "light", "portrait"],
  "art": 0
}
```

### 5.3 Data Processing

The `script.js` file reads the original data from `artists.json`.

It uses the artist data to calculate popularity scores, relevance scores, engagement rates and final ranking scores.

These calculated results are used to display recommended artworks, ranking changes and creator group statistics on the website.

### 5.4 Data Updates and Export

When users change the ranking weights, JavaScript recalculates the ranking results and updates the website automatically.

The original artist data remains unchanged.

Users can download two types of files from the Evidence page:

- **JSON:** The original artist dataset.
- **CSV:** The artist data and calculated results based on the current ranking weights.

All calculations take place in the browser. No external database is required, and the project does not collect personal information.

### 5.5 Data Limitations

All artist names, artwork titles, interaction counts and impression counts are fictional and were constructed for this experiment.

The dataset is designed to illustrate differences in initial visibility between creator groups. It is not representative of actual Instagram users or real-world platform statistics.

The creator groups and content tags are constructed classifications rather than objective measurements of artistic quality.

---

## 6. Known Issues and Troubleshooting

### 6.1 Development Issues

Some element IDs and class names did not match, which caused the artworks, page layouts and interactive functions to display incorrectly.

### 6.2 Troubleshooting

If the website does not work correctly, try the following steps:

- Make sure all four core files are stored in the same folder.
- Check that the file names and extensions are correct.
- Open the website using Live Server rather than opening the HTML file directly.
- Refresh the browser after making changes to the code.
- Open the browser console to check for JavaScript error messages.

### 6.3 Project Limitations

The prototype uses a small synthetic dataset of 12 artists and a simplified ranking algorithm.

The model only considers historical popularity and thematic relevance. It does not include all the factors used by real social media recommendation systems.

The artwork tags and creator groups are constructed classifications and may introduce their own biases.

Although changing the ranking weights can increase the representation of emerging artists in this experiment, this does not necessarily mean that the reworked algorithm is fairer.

The prototype demonstrates how ranking rules can influence visibility rather than providing a complete solution to algorithmic inequality.

---

## 7. AI Disclosure

I used ChatGPT as an assistive tool throughout the development of this project.

The main purposes of using AI were:

- **Topic selection:** Discussing potential research topics and exploring project ideas.
- **Concept development:** Brainstorming the project direction, structure and interactive features.
- **Synthetic data generation:** Generating fictional artist names, artwork titles and simulated artist data.
- **Artwork generation:** Generating abstract artworks through the Canvas API.
- **Documentation:** Organising project documentation.

AI helped me explore different possibilities of the project. I selected the project direction based on my background in illustration and my interest in the visibility of artists on social media.