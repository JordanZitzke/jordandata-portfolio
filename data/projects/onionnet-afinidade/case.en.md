## Plan · Problem and business question

Bringing a new drug to market costs US$ 1.3 billion on average, and measuring in the lab how strongly a candidate molecule binds to a target protein is one of the bottlenecks on the way. **Scoring functions** estimate that affinity on a computer and rank the candidates of a virtual screening. In practice, it is a regression whose ranking decides where lab money gets spent.

The thesis question: **does adding explicit molecular interaction information, such as hydrophobic contacts and hydrogen bonds, to the input of a reference CNN (OnionNet) improve the prediction?** And just as important: how do we know whether a gain is real or just training luck?

## Analyze · Data and cleaning

- **Source:** PDBbind v2020, with 19,443 protein–ligand complexes.
- **Cleaning:** I removed IC50 measurements, which depend on experimental conditions. That left **12,253 complexes**, prepared by a molecular ETL pipeline (Open Babel, with RDKit as fallback). Failures go to a log without stopping the batch.
- **Split:** 10,968 for training, 1,000 for validation and 285 for testing. The test set is **CASF-2016**, the field's official benchmark, kept apart from training.
- **No leakage:** the `StandardScaler` is fitted on training and validation only, and the saved epoch depends only on validation loss.

## Construct · Method and model

- **Input:** each complex becomes a 64 × 60 matrix (3,840 features): contact counts per element pair across 60 distance shells. The new channels mark only hydrophobic pairs and hydrogen bonds, annotated with PLIP.
- **Five configurations** with the same architecture and hyperparameters. Only the input (Hydrophobic, Hbond, Merge) or the dense part (MergeDense) changes. It is a controlled comparison against the **Baseline**.
- **Metric:** Pearson correlation (R) on CASF-2016, the same one used to compare methods in the literature. RMSE as support.
- **Validation:** **10 training runs per configuration** (60 in total, 240 hours on CPU), because a single run cannot separate effect from noise. Comparisons use Welch's t-test, Cohen's d and paired bootstrap with 10,000 resamples, with Holm correction for multiple comparisons.

<!-- chart:ruido -->

## Execute · Findings, recommendation and next steps

**Key finding: no change stood out from the noise.** In the 4 comparisons with the Baseline, every p was above 0.50 and the effects were negligible or small (|d| < 0.35). Among the ensembles, 9 of the 10 differences had a confidence interval containing zero. The only exception did not survive the Holm correction.

**What worked: the ensemble.** Averaging the predictions of the 10 models, which the statistical analysis already required, raised R by +0.016 to +0.021 **in all 5 configurations**, without training a single extra model. The best result (R = 0.792) is close to the top published methods and well above classic industry tools such as AutoDock Vina.

<!-- chart:benchmark -->

**Why there was no gain.** Auditing the saved scalers, I found new channels that were 99.91% to 99.97% zeros, with z-scores of up to ~109 for single counts: the new signal is too rare for the scaling used. The same audit ruled out a sixth configuration: I proved that the channels weighted by electronegativity became exact copies of the original channel after scaling (difference on the order of 1e-15). It was dropped from the analysis.

**Recommendation.** Compare models over several runs with a statistical test, never a single run, because published gains in the field are often the same size as the noise. And use the models that analysis already produces as an ensemble: a guaranteed gain at no extra cost.

**Limitations.**

- Only the _scoring power_ of CASF-2016 was evaluated. The benchmark's other three criteria were left out.
- The split does not control sequence similarity, so the absolute values are optimistic for targets with no similar examples in training.
- With 10 runs, very small effects may go unnoticed. Lack of significance does not prove the models are equivalent.

**Next steps:** handle rare counts before scaling (log, clipping, `MaxAbsScaler`) and test per-atom weights, such as partial charges, instead of per-element weights.
