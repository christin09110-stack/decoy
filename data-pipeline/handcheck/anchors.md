
## PR #11572 KAFKA-14645 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-14645: Use plugin classloader when retrieving connector plugin config definitions (#13148)
  broken AbstractHerder.java:760  List<ConfigKeyInfo> results = new ArrayList<>();
  broken AbstractHerder.java:761  ConfigDef configDefs;
  broken AbstractHerder.java:763  Plugins p = plugins();
  broken AbstractHerder.java:786  } catch (ClassNotFoundException cnfe) {
  broken AbstractHerder.java:787  throw new NotFoundException("Unknown plugin " + pluginName + ".");
  broken AbstractHerder.java:789  for (ConfigDef.ConfigKey configKey : configDefs.configKeys().values()) {
  broken AbstractHerder.java:790  results.add(AbstractHerder.convertConfigKey(configKey));
  broken AbstractHerder.java:792  return results;
  - [AUTO|RE] AbstractHerder.java line=None orig=787 side=RIGHT outdated=True -> B[787, 787] dist=0 (line edited later; fuzzy match r=0.88, ctx(4 lines)->787) by C0urante
      on: 'throw new BadRequestException("Unknown plugin " + pluginName + ".");'
      B has: 'throw new NotFoundException("Unknown plugin " + pluginName + ".");'
      says: 'Nit: a 404 here might make more sense\r\n```suggestion\r\n            throw new NotFoundException("Unknown plugin " + pluginName + ".");\r\n```'
  - [AUTO|RE] AbstractHerder.java line=759 orig=759 side=RIGHT outdated=True -> B[759, 759] dist=1 (text match (5 lines)) by C0urante,tombentley
      on: 'public List<ConfigKeyInfo> connectorPluginConfig(String pluginName) {'
      says: 'Should it really be called `connectorPluginConfig` when it handles other plugins too?'
  - [AUTO|RE] AbstractHerder.java line=758 orig=754 side=RIGHT outdated=True -> B[758, 758] dist=2 (text match (5 lines)) by C0urante
      on: '@Override'
      says: '(Left thoughts in `ConnectorPluginsResource` about possible ways we could refactor this to reduce the workload on the REST layer to handle some of the classloading logic.)'

## PR #12870 KAFKA-14744 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-14744; NPE while converting OffsetFetch from version < 8 to version >= 8 (#13295)
  broken OffsetFetchRequest.java:235  new OffsetFetchRequestData.OffsetFetchRequestGroup().setGroupId(data.groupId());
  broken OffsetFetchRequest.java:237  data.topics().forEach(topic -> {
  broken OffsetFetchRequest.java:238  group.topics().add(new OffsetFetchRequestTopics()
  broken OffsetFetchRequest.java:239  .setName(topic.name())
  broken OffsetFetchRequest.java:240  .setPartitionIndexes(topic.partitionIndexes())
  - [AUTO|RE] OffsetFetchRequest.java line=237 orig=237 side=RIGHT outdated=True -> B[237, 237] dist=0 (text match (5 lines)) by jolshan,philipnee
      on: 'data.topics().forEach(topic -> {'
      says: 'Do you think this can be a bit more intuitive?\r\n```\r\ngroup.topics.addAll(\r\n  data.topics().stream().map(new Offset...).collect(Collections.toList())\r\n)\r\n```'
  - [AUTO|RE] OffsetFetchRequest.java line=233 orig=233 side=RIGHT outdated=True -> B[233, 233] dist=2 (text match (5 lines)) by philipnee
      on: '} else {'
      says: 'The else block is not needed.'

## PR #11323 KAFKA-14809 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-14809 Fix logging conditional on WorkerSourceTask (#13386)
  broken WorkerSourceTask.java:479  if (committableOffsets.isEmpty()) {
  broken WorkerSourceTask.java:488  log.info("{} Committing offsets for {} acknowledged messages", this, committableOffsets.numCommittableMessages
  broken WorkerSourceTask.java:489  if (committableOffsets.hasPending()) {
  broken WorkerSourceTask.java:493  committableOffsets.numUncommittableMessages(),
  broken WorkerSourceTask.java:494  committableOffsets.numDeques(),
  broken WorkerSourceTask.java:495  committableOffsets.largestDequePartition(),
  broken WorkerSourceTask.java:496  committableOffsets.largestDequeSize()
  - [AUTO|RE] WorkerSourceTask.java line=None orig=499 side=RIGHT outdated=True -> B[491, 499] dist=0 (line edited later; fuzzy match r=0.67, ctx(1 lines)->499) by rhauch
      on: 'log.info("There are currently no pending messages for this offset commit; all messages since the last commit h'
      B has: 'log.debug("{} There are currently no pending messages for this offset commit; "'
      says: 'As you point out, the old log message was:\r\n```\r\n log.info("{} flushing {} outstanding messages for offset commit", this, outstandingMessages.size());\r\n```\r\nThis log message had two things it\'d be nice to keep:\r\n1. `this'
  - [AUTO|RE] WorkerSourceTask.java line=None orig=477 side=RIGHT outdated=True -> B[475, 476] dist=3 (line edited later; fuzzy match r=0.65, ctx(2 lines)->476) by rhauch
      on: 'this.committableOffsets = new HashMap<>();'
      B has: 'this.committableOffsets = CommittableOffsets.EMPTY;'
      says: "In any of the cases below where we call `offsetWriter.cancelFlush()`, it appears that we're relying upon the offset writer to keep the offsets that it was unable to flush -- we're always computing new offsets at this poi"
  - [AUTO|  ] WorkerSourceTask.java line=None orig=483 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rhauch
      on: '// buffer to flush. This is useful since this can feed into metrics to monitor, e.g.'
      says: 'What do you mean by "we still waited for the data in the buffer to flush"? The `beginFlush()` method doesn\'t actually do any flushing; it merely performs the snapshot of the offset writer\'s data.'

## PR #11920 KAFKA-14774 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-14774 the removed listeners should not be reconfigurable (#13326)
  broken DynamicBrokerConfig.scala:208  private val reconfigurables = new CopyOnWriteArrayList[Reconfigurable]()
  - [AUTO|RE] DynamicBrokerConfig.scala line=None orig=208 side=RIGHT outdated=True -> B[209, 209] dist=1 (line edited later; fuzzy match r=0.78, ctx(1 lines)->209) by dajac
      on: 'private val brokerReconfigurables = mutable.Buffer[BrokerReconfigurable]()'
      B has: 'private val brokerReconfigurables = new CopyOnWriteArrayList[BrokerReconfigurable]()'
      says: 'Is it worth doing the same for this one in order to avoid a similar issue in the future?'
  - [AUTO|RE] DynamicBrokerConfig.scala line=None orig=207 side=RIGHT outdated=True -> B[207, 207] dist=1 (line edited later; fuzzy match r=0.99, ctx(4 lines)->207) by dajac
      on: '// collections, while another thread is iterating over them'
      B has: '// collections, while another thread is iterating over them.'
      says: 'nit: Could we add `.` at the end of the sentence?'

## PR #13374 KAFKA-15114 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15114: Update StorageTool help for creating SCRAM credentials to specify name instead of user. (#13904)
  broken StorageTool.scala:122  |'SCRAM-SHA-256=[user=alice,password=alice-secret]'
  broken StorageTool.scala:123  |'SCRAM-SHA-512=[user=alice,iterations=8192,salt="N3E=",saltedpassword="YCE="]'""".stripMargin)
  - [AUTO|RE] StorageTool.scala line=None orig=120 side=RIGHT outdated=True -> B[121, 121] dist=1 (line gone from B; placed after 4 preceding hunk lines) by omkreddy
      on: 'help("Additional Bootstrap Metadata to add to the cluster.")'
      says: 'ca we mention about scram in the description and example record as given in KIP'

## PR #13828 KAFKA-15135 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15135: fix(storage): pass endpoint configurations as client common to TBRLMM (#13938)
  broken RemoteLogManager.java:240  rlmmProps.put("bootstrap.servers", e.host() + ":" + e.port());
  broken RemoteLogManager.java:241  rlmmProps.put("security.protocol", e.securityProtocol().name);
  - [AUTO|RE] RemoteLogManager.java line=240 orig=236 side=RIGHT outdated=True -> B[240, 240] dist=0 (text match (2 lines)) by divijvaidya
      on: 'rlmmProps.put("bootstrap.servers", e.host() + ":" + e.port());'
      says: 'please use the constant `CommonClientConfigs.BOOTSTRAP_SERVERS_CONFIG`'
  - [AUTO|RE] RemoteLogManager.java line=241 orig=237 side=RIGHT outdated=True -> B[241, 241] dist=0 (text match (3 lines)) by divijvaidya
      on: 'rlmmProps.put("security.protocol", e.securityProtocol().name);'
      says: 'please use the constant CommonClientConfigs.SECURITY_PROTOCOL_CONFIG'
  - [AUTO|RE] RemoteLogManager.java line=239 orig=235 side=RIGHT outdated=True -> B[239, 239] dist=1 (text match (1 lines)) by divijvaidya
      on: 'endpoint.ifPresent(e -> {'
      says: 'missing property `cluster.id` as per https://github.com/apache/kafka/blob/513e1c641d63c5e15144f9fcdafa1b56c5e5ba09/storage/api/src/main/java/org/apache/kafka/server/log/remote/storage/RemoteLogMetadataManager.java#L49'
  - [    |  ] RemoteLogManager.java line=None orig=229 side=RIGHT outdated=True -> B[229, 229] dist=11 (line edited later; fuzzy match r=0.88, no ctx) by satishd
      on: 'public void endPoint(EndPoint endpoint) {'
      B has: 'public void onEndPointCreated(EndPoint endpoint) {'
      says: 'Can you rename it to `onEndPointCreated` or any other better name?'

## PR #13489 KAFKA-15218 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15218: Avoid NPE thrown while deleting topic and fetch from follower concurrently (#14051)
  broken Partition.scala:992  val storedBrokerEpoch = remoteReplicasMap.get(followerReplicaId).stateSnapshot.brokerEpoch
  - [AUTO|RE] Partition.scala line=None orig=989 side=RIGHT outdated=True -> B[990, 990] dist=2 (line edited later; fuzzy match r=0.99, ctx(4 lines)->990) by junrao
      on: '//    request broker epoch is -1 which bypass the epoch verification.'
      B has: '//    request broker epoch is -1 which bypasses the epoch verification.'
      says: 'bypass => bypasses'

## PR #13429 KAFKA-15202 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15202: Fix MM2 offset translation when syncs are variably spaced (#14156)
  broken OffsetSyncStore.java:192  updateSyncArray(mutableSyncs, offsetSync);
  broken OffsetSyncStore.java:230  private void updateSyncArray(OffsetSync[] syncs, OffsetSync offsetSync) {
  broken OffsetSyncStore.java:242  OffsetSync oldValue = syncs[0];
  broken OffsetSyncStore.java:251  boolean isRecent = invariantB(syncs[previous], oldValue, previous, current);
  broken OffsetSyncStore.java:254  boolean separatedFromPrevious = invariantC(syncs[previous], oldValue, previous);
  broken OffsetSyncStore.java:257  int next = current + 1;
  broken OffsetSyncStore.java:258  boolean separatedFromNext = next >= SYNCS_PER_PARTITION || invariantC(oldValue, syncs[next], current);
  broken OffsetSyncStore.java:260  if (isRecent && separatedFromPrevious && separatedFromNext) {
  broken OffsetSyncStore.java:261  replacement = oldValue;
  broken OffsetSyncStore.java:277  oldValue = syncs[current];
  - [AUTO|RE] OffsetSyncStore.java line=242 orig=238 side=RIGHT outdated=True -> B[242, 242] dist=0 (text match (1 lines)) by C0urante
      on: 'OffsetSync oldValue = syncs[0];'
      says: 'This is completely optional; feel free to include/not include/modify at your discretion\r\n```suggestion\r\n        // The most-recently-discarded offset sync\r\n        // We track this since it may still be eligible for use '
  - [    |RE] OffsetSyncStore.java line=None orig=181 side=RIGHT outdated=True -> B[191, 191] dist=1 (line edited later; fuzzy match r=0.82, no ctx) by C0urante
      on: 'OffsetSync[] mutableSyncs = Arrays.copyOf(syncs, Long.SIZE);'
      B has: 'OffsetSync[] mutableSyncs = Arrays.copyOf(syncs, SYNCS_PER_PARTITION);'
      says: "`Long.SIZE` is used in several places in this change. Could we pull it out into a constant like `SYNCS_PER_PARTITION`?\r\n\r\nIf there's a special reason we're using `Long.SIZE` for that value, we should probably also add a "
  - [    |RE] OffsetSyncStore.java line=None orig=180 side=RIGHT outdated=True -> B[190, 190] dist=2 (line edited later; fuzzy match r=0.94, ctx(4 lines)->190) by C0urante
      on: '// TODO: batch updates so that this copy can be performed less often for high-volume sync topics.'
      B has: '// TODO: consider batching updates so that this copy can be performed less often for high-volume sync topics.'
      says: 'If we know with certainty that this change will yield significant improvement, we should file a follow-up ticket for it.\r\n\r\nOn the other hand, if this is more of a "we may want to look into it" sort of TODO, then we shou'
  - [AUTO|RE] OffsetSyncStore.java line=None orig=245 side=RIGHT outdated=True -> B[249, 249] dist=2 (line edited later; fuzzy match r=0.84, ctx(4 lines)->249) by C0urante
      on: '// Consider using oldValue instead of replacement, which allows us to keep more distinct values stored'
      B has: '// We can potentially use oldValue instead of replacement, allowing us to keep more distinct values stored'
      says: 'I read this as a TODO at first; the "Consider ..." language threw me. Do you think this might be clearer?\r\n```suggestion\r\n            // We can potentially use oldValue instead of replacement, which allows us to keep mor'
  - [AUTO|RE] OffsetSyncStore.java line=264 orig=260 side=RIGHT outdated=True -> B[264, 264] dist=3 (text match (5 lines)) by C0urante
      on: '// The replacement variable always contains a value which satisfies the invariants for this index.'
      says: '```suggestion\r\n            // The replacement variable always contains a value which satisfies the invariants for this index.\r\n            // Note that this does not mean that we have to use the replacement (since the in'
  - [    |  ] OffsetSyncStore.java line=235 orig=218 side=RIGHT outdated=True -> B[235, 235] dist=5 (text match (1 lines)) by C0urante,urbandan
      on: 'if (!readToEnd || syncs[0].upstreamOffset() > upstreamOffset) {'
      says: "Doesn't the `!readToEnd` part of this condition cause us to drop older offset syncs? Don't we want to hold onto those in order to be able to translate older upstream offsets on a best-effort basis (as long as there are r"
  - [    |  ] OffsetSyncStore.java line=272 orig=266 side=RIGHT outdated=True -> B[272, 272] dist=5 (text match (4 lines)) by C0urante
      on: '// Invariant B holds for syncs[current]: it must also hold for all later values'
      says: 'Why? (Feel free to explain via GH discussion thread instead of code comments if a succinct explanation is difficult.)'
  - [AUTO|  ] OffsetSyncStore.java line=None orig=198 side=RIGHT outdated=True -> B[200, 214] dist=8 (line gone from B; placed after 1 preceding hunk lines) by C0urante
      on: 'log.trace("New sync {} applied, new state is {}", offsetSync, stateString);'
      says: 'Could we pull this out into a separate method? Maybe something like `logUpdatedSyncs`.'
  - [    |  ] OffsetSyncStore.java line=None orig=175 side=RIGHT outdated=True -> B[182, 183] dist=9 (line edited later; fuzzy match r=0.75, no ctx) by C0urante
      on: 'offsetSyncs.compute(sourceTopicPartition, (ignored, syncs) -> updateExistingSyncs(syncs, offsetSync));'
      B has: 'offsetSyncs.compute(sourceTopicPartition, (ignored, syncs) ->'
      says: 'This can be a single statement:\r\n```suggestion\r\n        offsetSyncs.compute(sourceTopicPartition, (ignored, syncs) ->\r\n                syncs == null\r\n                        ? createInitialSyncs(offsetSync)\r\n            '
  - [    |  ] OffsetSyncStore.java line=None orig=285 side=RIGHT outdated=True -> B[286, 286] dist=9 (line edited later; fuzzy match r=0.99, ctx(4 lines)->291) by C0urante
      on: 'private boolean invariantC(OffsetSync iSync, OffsetSync jSync, int i, int j) {'
      B has: 'private boolean invariantB(OffsetSync iSync, OffsetSync jSync, int i, int j) {'
      says: "We don't use `j` in this invariant:\r\n```suggestion\r\n    private boolean invariantC(OffsetSync iSync, OffsetSync jSync, int i) {\r\n```"
  - [    |  ] OffsetSyncStore.java line=287 orig=281 side=RIGHT outdated=True -> B[287, 287] dist=10 (text match (5 lines)) by C0urante
      on: 'long bound = jSync.upstreamOffset() + (1L << j) - (1L << i);'
      says: 'Is my understanding correct that the right-hand expression here is at risk of overflow and, to account for that, we include the `bound < 0` condition in the return statement below?'
  - [AUTO|  ] OffsetSyncStore.java line=None orig=257 side=RIGHT outdated=True -> B[217, 217] dist=13 (line edited later; fuzzy match r=0.69, no ctx) by C0urante
      on: 'private OffsetSync lookupLatestSync(OffsetSync[] syncs, long offset) {'
      B has: 'private OffsetSync[] createInitialSyncs(OffsetSync firstSync) {'
      says: 'Nit: it could be a little clearer to rename the `offset` parameter to `upstreamOffset`'
  - [AUTO|  ] OffsetSyncStore.java line=None orig=191 side=RIGHT outdated=True -> B[207, 207] dist=15 (line edited later; fuzzy match r=0.88, no ctx) by C0urante
      on: '// Print only if the sync is interesting, a series of repeated syncs will appear as ,,,,,'
      B has: '// Print only if the sync is interesting, a series of repeated syncs will be elided'
      says: "I think this might confuse some users, since you'd basically have to look at this exact line in the source code to know what a series of consecutive commas represents.\r\n\r\nIMO we should either skip identical consecutive e"
  - [    |  ] OffsetSyncStore.java line=292 orig=286 side=RIGHT outdated=True -> B[292, 292] dist=15 (text match (1 lines)) by C0urante
      on: 'long bound = jSync.upstreamOffset() + (1L << Math.max(i - 2, 0));'
      says: 'Same question RE overflow susceptibility and handling'
  - [    |  ] OffsetSyncStore.java line=None orig=52 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by C0urante
      on: '* offset syncs for the topic were eligible for compaction at the time of the initial read-to-end.'
      says: 'I\'m unclear on what exactly this part refers to--does it cover the case where syncs for earlier offsets have been wiped due to compaction? If so, we may want to clarify that offset syncs were "lost due to compaction" ins'
  - [AUTO|  ] OffsetSyncStore.java line=None orig=258 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by C0urante
      on: '// optimization: skip loop if every sync in the store is ahead of the requested offset'
      says: "Do we think this will be necessary? IIUC this logic isn't really on a hot path performance-wise.\r\n\r\nWe could also do a binary search across the elements of the `syncs` array instead of a linear search if we really want t"
  - [AUTO|  ] OffsetSyncStore.java line=None orig=242 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by C0urante
      on: '// State after e: [e,,d,,c,,a, ... ,a] (buckets 0-1 written)'
      says: "I've been trying to read this part for the last 20 minutes and still can't really understand the concept it's trying to relay.\r\n\r\nCould it help to refer back to the invariants mentioned in the Javadoc for this class and "
  - [    |  ] OffsetSyncStore.java line=None orig=58 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by C0urante
      on: '* compaction at the time of the initial read-to-end.'
      says: 'I\'m still not a huge fan of the "eligible for compaction" phrase here and above. It does seem to cover the exact scenarios it intends to, but it\'s a bit misleading. The fears we have about reusing offset syncs for which '

## PR #11220 KAFKA-15102 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15102: Add replication.policy.internal.topic.separator.enabled property to MirrorMaker 2 (KIP-949) (#14082)
  broken DefaultReplicationPolicy.java:75  return separator + "internal";
  broken DefaultReplicationPolicy.java:79  return separator + "checkpoints" + internalSuffix();
  broken DefaultReplicationPolicy.java:84  return "mm2-offset-syncs" + separator + clusterAlias + internalSuffix();
  - [AUTO|RE] DefaultReplicationPolicy.java line=None orig=78 side=RIGHT outdated=True -> B[78, 78] dist=1 (line edited later; fuzzy match r=0.98, ctx(4 lines)->78) by mimaison
      on: 'private String checkpointTopicSufficx() {'
      B has: 'private String checkpointsTopicSuffix() {'
      says: '`checkpointTopicSufficx` -> `checkpointsTopicSuffix`\r\n'
  - [AUTO|RE] DefaultReplicationPolicy.java line=None orig=83 side=RIGHT outdated=True -> B[83, 83] dist=1 (line edited later; fuzzy match r=0.90, ctx(4 lines)->83) by mimaison
      on: 'public String offsetSyncTopic(String targetAlias) {'
      B has: 'public String offsetSyncsTopic(String clusterAlias) {'
      says: "Should we name the argument `clusterAlias` as it's not necessarily the target cluster alias?"

## PR #9726 KAFKA-15377 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15377: Don't expose externalized secret values in tasks-config API endpoint (#14244)
  broken AbstractHerder.java:276  configs.put(cti, configState.taskConfig(cti));
  broken StandaloneHerder.java:440  callback.onCompletion(new NotFoundException("Connector " + connName + " not found"), tasksConfig);
  - [AUTO|RE] StandaloneHerder.java line=None orig=441 side=RIGHT outdated=True -> B[439, 439] dist=1 (line edited later; fuzzy match r=0.67, ctx(4 lines)->439) by kkonstantine
      on: 'if (tasksConfig == null) {'
      B has: 'if (tasksConfig.isEmpty()) {'
      says: "If you change above, don't forget to check with empty here. "

## PR #13408 KAFKA-15353 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15353: make sure AlterPartitionRequest.build() is idempotent (#14236)
  broken AlterPartitionRequest.java:88  List<Integer> newIsr = new ArrayList<>(partitionData.newIsrWithEpochs().size());
  broken AlterPartitionRequest.java:89  partitionData.newIsrWithEpochs().forEach(brokerState -> {
  broken AlterPartitionRequest.java:90  newIsr.add(brokerState.brokerId());
  broken AlterPartitionRequest.java:92  partitionData.setNewIsr(newIsr);
  broken AlterPartitionRequest.java:93  partitionData.setNewIsrWithEpochs(Collections.emptyList());
  - [AUTO|RE] AlterPartitionRequest.java line=None orig=88 side=RIGHT outdated=True -> B[88, 88] dist=0 (line gone from B; placed after 4 preceding hunk lines) by dajac
      on: 'List<Integer> newIsr = new LinkedList<>();'
      says: 'nit: Should we use an ArrayList initialized with the correct size?'

## PR #13275 KAFKA-15511 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15511: Handle CorruptIndexException in RemoteIndexCache (#14459)
  broken RemoteIndexCache.java:296  } catch (CorruptRecordException ex) {
  - [AUTO|RE] RemoteIndexCache.java line=None orig=294 side=RIGHT outdated=True -> B[297, 297] dist=1 (line edited later; fuzzy match r=0.81, ctx(4 lines)->297) by divijvaidya
      on: 'log.info("Error occurred while loading the stored index", ex);'
      B has: 'log.info("Error occurred while loading the stored index file {}", indexFile.getPath(), ex);'
      says: 'please add the index path to the log\r\n```\r\nat ${indexFile.toPath}", ex)\r\n```'
  - [    |  ] RemoteIndexCache.java line=None orig=302 side=RIGHT outdated=True -> B[305, 305] dist=9 (line edited later; fuzzy match r=0.72, ctx(4 lines)->305) by divijvaidya
      on: 'Files.copy(inputStream, tmpIndexFile.toPath());'
      B has: 'Files.copy(inputStream, tmpIndexFile.toPath(), StandardCopyOption.REPLACE_EXISTING);'
      says: 'I was about to create a ticket for this but while we are lurking in this code base, might as well change it right now. We need to add REPLACE_EXISTING here. Otherwise, we are not overwriting the corrupted file. We need a'
  - [    |  ] RemoteIndexCache.java line=None orig=196 side=RIGHT outdated=True -> B[282, 282] dist=14 (line gone from B; placed after 4 preceding hunk lines) by junrao
      on: '} catch (Exception e) {'
      says: 'Hmm, should we convert IOException to KafkaException?'
  - [    |  ] RemoteIndexCache.java line=596 orig=591 side=RIGHT outdated=True -> B[281, 281] dist=15 (line gone from B; placed after 2 preceding hunk lines) by junrao
      on: '} catch (Exception e) {'
      says: 'Should we propagate IOException?'
  - [    |  ] RemoteIndexCache.java line=None orig=340 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'public OffsetPosition lookupOffset(long targetOffset) throws IOException {'
      says: "This doesn't seem to throw IOException. Ditto for lookupTimestamp."
  - [    |  ] RemoteIndexCache.java line=None orig=233 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao,showuon
      on: 'int offset = Integer.parseInt(name.substring(0, firstIndex));'
      says: 'https://github.com/apache/kafka/pull/13342/files pointed out that we should parse long instead of int here. Should we just fix it here?'
  - [    |  ] RemoteIndexCache.java line=None orig=113 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: '* Visible for testing.'
      says: "stale comment? (since it's private now)"
  - [    |  ] RemoteIndexCache.java line=None orig=436 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: 'public Map<Uuid, Entry> entries() {'
      says: 'visible for testing I assume? (please add a doc) Otherwise we should not be exposing internal cache entries directly.'

## PR #12207 KAFKA-15537 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15537: Fix metadata downgrade documentation (#14484)
  broken FeatureControlManager.java:238  "downgrade because it might delete metadata information. Retry using " +
  broken FeatureControlManager.java:239  "UNSAFE_DOWNGRADE if you want to force the downgrade to proceed.");
  - [AUTO|RE] FeatureControlManager.java line=235 orig=235 side=RIGHT outdated=True -> B[235, 235] dist=3 (text match (5 lines)) by mumrah
      on: 'log.info("Downgrading metadata.version unsafely from {} to {}.", currentVersion, newVersion);'
      says: 'If we want to allow unsafe downgrades we should update the message just below'

## PR #14009 KAFKA-15532 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15532: non active controllers return 0 for ZkWriteBeforelag (#14478)
  broken QuorumControllerMetrics.java:122  if (dualWriteOffset() == 0) return 0L;
  - [AUTO|RE] QuorumControllerMetrics.java line=None orig=124 side=RIGHT outdated=True -> B[122, 124] dist=0 (line edited later; fuzzy match r=0.96, ctx(4 lines)->124) by mumrah
      on: 'return lastCommittedRecordOffset() - dualWriteOffset();'
      B has: 'else return lastCommittedRecordOffset() - dualWriteOffset();'
      says: "style nit: let's just do an if and else here rather than the fall-through "
  - [AUTO|RE] QuorumControllerMetrics.java line=None orig=122 side=RIGHT outdated=True -> B[124, 124] dist=2 (line edited later; fuzzy match r=0.96, ctx(2 lines)->121) by mumrah
      on: 'return lastCommittedRecordOffset() - dualWriteOffset();'
      B has: 'else return lastCommittedRecordOffset() - dualWriteOffset();'
      says: "Since we won't start updating dualWriteOffset until the migration is done, this returned value will just be equal to the lastCommittedRecordOffset which is ever-increasing. \r\n\r\nI think if dualWriteOffset is zero, we shou"
  - [    |  ] QuorumControllerMetrics.java line=None orig=118 side=RIGHT outdated=True -> B[117, 117] dist=5 (line gone from B; placed after 4 preceding hunk lines) by mumrah
      on: 'if (dualWriteModeState.get()) {'
      says: "This isn't quite right. As written, this atomic boolean won't get updated until we start dual-writing which comes much later than this class being constructed. We'll need to pass in a boolean from ControllerServer indica"

## PR #7577 KAFKA-15607 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15607: Fix NPE in MirrorCheckpointTask::syncGroupOffset (#14587)
  broken MirrorCheckpointTask.java:278  long latestDownstreamOffset = targetConsumerOffset.get(topicPartition).offset();
  broken MirrorCheckpointTask.java:279  if (latestDownstreamOffset >= convertedOffset.offset()) {
  broken MirrorCheckpointTask.java:280  log.trace("latestDownstreamOffset {} is larger than or equal to convertedUpstreamOffset {} for "
  broken MirrorCheckpointTask.java:281  + "TopicPartition {}", latestDownstreamOffset, convertedOffset.offset(), topicPartition);
  broken MirrorCheckpointTask.java:282  continue;
  - [AUTO|RE] MirrorCheckpointTask.java line=None orig=279 side=RIGHT outdated=True -> B[280, 280] dist=0 (line edited later; fuzzy match r=0.93, ctx(4 lines)->280) by mimaison
      on: 'log.trace("latestDownstreamOffset {} is larger than convertedUpstreamOffset {} for "'
      B has: 'log.trace("latestDownstreamOffset {} is larger than or equal to convertedUpstreamOffset {} for "'
      says: '`larger or equal`?'
  - [AUTO|  ] MirrorCheckpointTask.java line=None orig=283 side=RIGHT outdated=True -> B[253, 269] dist=9 (line edited later; fuzzy match r=0.68, no ctx) by bseenu
      on: 'offsetToSync.put(entry.getKey(), convertedUpstreamOffset.get(topicPartition));'
      B has: 'OffsetAndMetadata convertedOffset = convertedUpstreamOffset.get(topicPartition);'
      says: 'I would like to propose the following change to take care of the source consumer group changes\r\n```suggestion\r\n             for (Map.Entry<TopicPartition, OffsetAndMetadata> convertedEntry : convertedUpstreamOffset.entry'
  - [    |  ] MirrorCheckpointTask.java line=None orig=258 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by ryannedolan
      on: '// is smaller than the current consumer offset in the target, per partition'
      says: "Why skip the entire checkpoint if a single downstream partition is ahead of the checkpoint? I guess that's the safest approach -- but are we sure we can't just skip that partition and write the rest?"

## PR #14115 KAFKA-15689 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15689: Logging skipped event when expected migration state is wrong (#14646)
  broken KRaftMigrationDriver.java:300  private boolean checkDriverState(MigrationDriverState expectedState) {
  broken KRaftMigrationDriver.java:305  expectedState, migrationState, this.getClass().getSimpleName());
  broken KRaftMigrationDriver.java:548  if (checkDriverState(MigrationDriverState.WAIT_FOR_CONTROLLER_QUORUM)) {
  broken KRaftMigrationDriver.java:594  if (checkDriverState(MigrationDriverState.WAIT_FOR_BROKERS)) {
  broken KRaftMigrationDriver.java:606  if (checkDriverState(MigrationDriverState.BECOME_CONTROLLER)) {
  broken KRaftMigrationDriver.java:624  if (!checkDriverState(MigrationDriverState.ZK_MIGRATION)) {
  broken KRaftMigrationDriver.java:683  if (checkDriverState(MigrationDriverState.SYNC_KRAFT_TO_ZK)) {
  broken KRaftMigrationDriver.java:702  if (checkDriverState(MigrationDriverState.KRAFT_CONTROLLER_TO_BROKER_COMM)) {
  - [AUTO|RE] KRaftMigrationDriver.java line=None orig=304 side=RIGHT outdated=True -> B[304, 304] dist=1 (line edited later; fuzzy match r=0.94, ctx(4 lines)->304) by cmccabe
      on: 'log.debug("Expected driver state {} but found {}. Not running this event {}.",'
      B has: 'log.info("Expected driver state {} but found {}. Not running this event {}.",'
      says: "Should this be `info`? It won't happen often, will it?"

## PR #13434 KAFKA-15800 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15800: Prevent DataExceptions from corrupting KafkaOffsetBackingStore (#14718)
  broken OffsetUtils.java:92  Object deserializedKey = keyConverter.toConnectData("", partitionKey).value();
  - [AUTO|RE] OffsetUtils.java line=None orig=92 side=RIGHT outdated=True -> B[92, 92] dist=0 (line edited later; fuzzy match r=0.96, ctx(4 lines)->92) by C0urante
      on: 'Object deserializedValue = keyConverter.toConnectData("", partitionKey).value();'
      B has: 'Object deserializedKey = keyConverter.toConnectData("", partitionKey).value();'
      says: 'Should this be `deserializedKey`?'
  - [AUTO|RE] OffsetUtils.java line=None orig=93 side=RIGHT outdated=True -> B[93, 93] dist=1 (line edited later; fuzzy match r=0.93, no ctx) by C0urante
      on: 'if (!(deserializedValue instanceof List)) {'
      B has: 'if (!(deserializedKey instanceof List)) {'
      says: "Worth adding logic to explicitly handle null? I know that it'll be implicitly handled by this condition but the message `Expected type: java.util.List, actual type: null` kind of looks like an error in the logging logic "

## PR #12850 KAFKA-15755 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-15755: LeaveGroupResponse v0 - v2 loses its member under certain error conditions (#14635)
  broken LeaveGroupResponse.java:70  Errors topLevelError = Errors.forCode(data.errorCode());
  broken LeaveGroupResponse.java:71  short errorCode = getError(topLevelError, data.members()).code();
  broken LeaveGroupResponse.java:72  this.data = new LeaveGroupResponseData().setErrorCode(errorCode);
  - [AUTO|RE] LeaveGroupResponse.java line=None orig=70 side=RIGHT outdated=True -> B[72, 72] dist=0 (line edited later; fuzzy match r=0.76, ctx(4 lines)->70) by jeffkbkim,jolshan
      on: 'this.data = new LeaveGroupResponseData()'
      B has: 'this.data = new LeaveGroupResponseData().setErrorCode(errorCode);'
      says: "This seems to be normalizing the response? Seems like we just need to set the error code, but its done in a way that's a little confusing. Why do we need to getError when we have the data.errorCode?\r\n\r\nIs it because it c"

## PR #6363 KAFKA-15888 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15888: DistributedHerder log context should not use the same client ID for each Connect worker by default (#14825)
  broken DistributedHerder.java:115  private static final AtomicInteger CONNECT_CLIENT_ID_SEQUENCE = new AtomicInteger(1);
  broken DistributedHerder.java:194  String clientId = clientIdConfig.length() <= 0 ? "connect-" + CONNECT_CLIENT_ID_SEQUENCE.getAndIncrement() : c
  - [AUTO|RE] DistributedHerder.java line=194 orig=194 side=RIGHT outdated=True -> B[194, 194] dist=0 (text match (5 lines)) by rhauch
      on: 'String clientId = clientIdConfig.length() <= 0 ? "connect-" + CONNECT_CLIENT_ID_SEQUENCE.getAndIncrement() : c'
      says: "Doesn't each process only have a single DistributedWorker instance? If so, then would `CONNECT_CLIENT_ID_SEQUENCE.getAndIncrement()` ever return something other than 1?"
  - [AUTO|RE] DistributedHerder.java line=194 orig=194 side=RIGHT outdated=True -> B[194, 194] dist=0 (text match (5 lines)) by ewencp
      on: 'String clientId = clientIdConfig.length() <= 0 ? "connect-" + CONNECT_CLIENT_ID_SEQUENCE.getAndIncrement() : c'
      says: "hmm, so this is a potentially interesting change. client.id can be used for some things like quotas. since this is for workers, i'm not sure we're actually changing behavior in any interesting way here, but we should con"

## PR #8900 KAFKA-16017 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16017: Checkpoint restored offsets instead of written offsets (#15044)
  broken RecordCollectorImpl.java:261  checkForException();
  - [AUTO|RE] RecordCollectorImpl.java line=None orig=258 side=RIGHT outdated=True -> B[259, 259] dist=2 (line edited later; fuzzy match r=1.00, ctx(4 lines)->259) by abbccdda
      on: '// tasks had any data in the current transaction and therefore there is no need to commit or abort it'
      B has: '// tasks had any data in the current transaction and therefore there is no need to commit or abort it.'
      says: 'nit: period at the end'
  - [    |  ] RecordCollectorImpl.java line=None orig=256 side=RIGHT outdated=True -> B[257, 257] dist=4 (text match (5 lines)) by abbccdda
      on: '// No need to abort transaction during a clean  close: either we have successfully committed the ongoing'
      says: 'nit: clean close'
  - [    |  ] RecordCollectorImpl.java line=None orig=287 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by chia7712,guozhangwang,mjsax
      on: '&& sendException.getCause().getMessage().equals("Failing batch since transaction was aborted")) {'
      says: 'Should we avoid passing this exception to ```ProductionExceptionHandler``` as it never breaks sent now.'

## PR #14685 KAFKA-16012 primary=False approved=False auto=True reanchored=False item=hit
F: KAFKA-16012: Ensure new leader information merged correctly with the current metadata (#15023)
  broken Metadata.java:430  this.cache = cache.mergeWith(cache.clusterResource().clusterId(), newNodes,
  broken Metadata.java:431  updatePartitionMetadata, Collections.emptySet(), Collections.emptySet(),
  broken Metadata.java:432  Collections.emptySet(), cache.cluster().controller(), topicIdsForUpdatedTopics,
  broken Metadata.java:433  (topic, isInternal) -> !updatedTopics.contains(topic));
  - [AUTO|  ] Metadata.java line=None orig=429 side=RIGHT outdated=True -> B[426, 426] dist=4 (line gone from B; placed after 1 preceding hunk lines) by ex172000,wcarlson5
      on: 'partMetadata -> log.trace("For {} updating to leader-id {}, leader-epoch {}.", partMetadata, partMetadata.lead'
      says: 'The log is already at trace level, why do we need the additional if check?'

## PR #13204 KAFKA-16015 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16015: Fix custom timeouts overwritten by defaults in LeaderElectionCommand (#15030)
  broken LeaderElectionCommand.java:102  props.setProperty(AdminClientConfig.DEFAULT_API_TIMEOUT_MS_CONFIG, Long.toString(timeoutMs.toMillis()));
  broken LeaderElectionCommand.java:103  props.setProperty(AdminClientConfig.REQUEST_TIMEOUT_MS_CONFIG, Long.toString(timeoutMs.toMillis() / 2));
  - [AUTO|RE] LeaderElectionCommand.java line=None orig=106 side=RIGHT outdated=True -> B[105, 105] dist=2 (line edited later; fuzzy match r=0.90, no ctx) by fvaleri
      on: 'Admin adminClient = Admin.create(props);'
      B has: 'try (Admin adminClient = Admin.create(props)) {'
      says: 'The Admin interface extends AutoCloseable, so we can use try-with-resources here.'
  - [    |  ] LeaderElectionCommand.java line=None orig=113 side=RIGHT outdated=True -> B[111, 111] dist=8 (line edited later; fuzzy match r=0.89, ctx(1 lines)->111) by fvaleri
      on: 'LOG.debug(String.format("Calling AdminClient.electLeaders(%s, %s)", electionType, partitions.orElse(null)));'
      B has: 'LOG.debug("Calling AdminClient.electLeaders({}, {})", electionType, partitions.orElse(null));'
      says: 'Why we need this extra logging?'
  - [    |  ] LeaderElectionCommand.java line=None orig=111 side=RIGHT outdated=True -> B[111, 111] dist=8 (line edited later; fuzzy match r=0.89, ctx(1 lines)->111) by mimaison
      on: 'LOG.debug(String.format("Calling AdminClient.electLeaders(%s, %s)", electionType, partitions.orElse(null)));'
      B has: 'LOG.debug("Calling AdminClient.electLeaders({}, {})", electionType, partitions.orElse(null));'
      says: 'Can we use string interpolation instead of using `String.format()` here?\r\nFor example something like: `LOG.debug("Calling AdminClient.electLeaders({}, {})", electionType, partitions.orElse(null));`'
  - [    |  ] LeaderElectionCommand.java line=None orig=98 side=RIGHT outdated=True -> B[91, 91] dist=11 (line edited later; fuzzy match r=0.97, ctx(4 lines)->91) by fvaleri
      on: '/* Note: No need to look at --all-topic-partitions as we want this to be None if it is use.'
      B has: '/* Note: No need to look at --all-topic-partitions as we want this to be null if it is use.'
      says: '```suggestion\r\n        /* Note: No need to look at --all-topic-partitions as we want this to be null if it is use.\r\n```'
  - [    |  ] LeaderElectionCommand.java line=None orig=120 side=RIGHT outdated=True -> B[118, 118] dist=15 (line edited later; fuzzy match r=0.89, ctx(4 lines)->118) by fvaleri
      on: 'System.err.println(message);'
      B has: 'System.out.println(message);'
      says: "This was printed on standard out. Maybe it's not correct, but we risk breaking custom tools parsing the output."

## PR #14648 KAFKA-16046 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16046: also fix stores for outer join (#15073)
  broken KeyValueStoreMaterializer.java:48  ? dslStoreSuppliers().keyValueStore(new DslKeyValueParams(materialized.storeName()))
  broken OuterStreamJoinStoreFactory.java:102  supplier = passedInDslStoreSuppliers.keyValueStore(new DslKeyValueParams(name));
  broken OuterStreamJoinStoreFactory.java:113  supplier = dslStoreSuppliers().keyValueStore(new DslKeyValueParams(name));
  broken OuterStreamJoinStoreFactory.java:118  supplier = dslStoreSuppliers().keyValueStore(new DslKeyValueParams(name));
  broken BuiltInDslStoreSuppliers.java:39  return Stores.persistentTimestampedKeyValueStore(params.name());
  broken DslKeyValueParams.java:32  public DslKeyValueParams(final String name) {
  broken DslKeyValueParams.java:50  return Objects.equals(name, that.name);
  broken DslKeyValueParams.java:55  return Objects.hash(name);
  broken DslWindowParams.java:103  && Objects.equals(isSlidingWindow, that.isSlidingWindow);
  broken DslWindowParams.java:114  isSlidingWindow
  - [    |RE] OuterStreamJoinStoreFactory.java line=None orig=95 side=RIGHT outdated=True -> B[113, 113] dist=0 (line edited later; fuzzy match r=0.92, no ctx) by ableegoldman,guozhangwang
      on: ': dslStoreSuppliers().keyValueStore(new DslKeyValueParams(name));'
      B has: 'supplier = dslStoreSuppliers().keyValueStore(new DslKeyValueParams(name));'
      says: 'I think this is going to resolve to the wrong store type in two cases where it should, at least in theory, be possible to select the right one:\r\n\r\n1) Users sets the global `dsl.store.suppliers` (ie the config) to an in-m'
  - [AUTO|RE] KeyValueStoreMaterializer.java line=None orig=50 side=RIGHT outdated=True -> B[49, 49] dist=1 (line edited later; fuzzy match r=0.64, no ctx) by ableegoldman
      on: 'supplier = materialized.storeSuppliers.keyValueStore('
      B has: ': (KeyValueBytesStoreSupplier) materialized.storeSupplier();'
      says: 'nit: since we simplified this part of the code so much, can we go one step further and refactor so that the `supplier` variable is final?'
  - [AUTO|RE] OuterStreamJoinStoreFactory.java line=None orig=100 side=RIGHT outdated=True -> B[103, 103] dist=1 (line edited later; fuzzy match r=0.84, ctx(4 lines)->100) by ableegoldman
      on: 'if (streamJoinedDslStoreSuppliers != null) {'
      B has: '} else if (streamJoined.thisStoreSupplier() != null) {'
      says: 'nice! This is finally looking good -- besides just doing the correct thing, it feels a lot easier to verify the logic now. And the clear comments definitely help'
  - [    |  ] BuiltInDslStoreSuppliers.java line=27 orig=23 side=RIGHT outdated=True -> B[27, 27] dist=12 (text match (1 lines)) by ableegoldman
      on: 'public class BuiltInDslStoreSuppliers {'
      says: 'I think we should probably have javadocs for this class and the two built-in implementations. They can be brief but should cover at least how/where to use them:\r\n1. how to configure an app-wide global default (including '

## PR #14852 KAFKA-16086 primary=True approved=True auto=True reanchored=False item=hit
F: KAFKA-16086: Fix memory leak in RocksDBStore (#15135)
  broken RocksDBStore.java:304  try {
  broken RocksDBStore.java:305  final Options options = new Options(dbOptions, defaultColumnFamilyDescriptor.getOptions());
  - [AUTO|  ] RocksDBStore.java line=None orig=308 side=RIGHT outdated=True -> B[311, 311] dist=6 (line edited later; fuzzy match r=0.83, no ctx) by cadonna
      on: '.filter(descriptor -> descriptor == defaultColumnFamilyDescriptor || allExisting.stream().anyMatch(existing ->'
      B has: '.filter(descriptor -> allExisting.stream().anyMatch(existing -> Arrays.equals(existing, descriptor.getName()))'
      says: "Wouldn't `allExisting.stream().anyMatch(existing -> Arrays.equals(existing, descriptor.getName()))` be enough?\r\nShould the addition of `descriptor == defaultColumnFamilyDescriptor` be a performance improvement?"
  - [    |  ] RocksDBStore.java line=None orig=330 side=RIGHT outdated=True -> B[312, 325] dist=7 (text match (2 lines, 19 occurrences, nearest)) by cadonna
      on: '}'
      says: 'Could you please extract this code to method with a meaningful name such that you do not need the inline comment? \r\nIf that does not work well, then comment on the extracted method.'
  - [AUTO|  ] RocksDBStore.java line=None orig=309 side=RIGHT outdated=True -> B[313, 315] dist=8 (text match (1 lines)) by cadonna
      on: '.collect(Collectors.toList());'
      says: 'nit:\r\nJust a proposal for better readability:\r\n```suggestion\r\n            final List<ColumnFamilyDescriptor> existingDescriptors = new LinkedList<>();\r\n            existingDescriptors.add(defaultColumnFamilyDescriptor);\r'
  - [    |  ] RocksDBStore.java line=None orig=294 side=RIGHT outdated=True -> B[295, 295] dist=9 (line edited later; fuzzy match r=0.93, no ctx) by cadonna
      on: 'List<ColumnFamilyHandle> openRocksDB(final DBOptions dbOptions,'
      B has: 'protected List<ColumnFamilyHandle> openRocksDB(final DBOptions dbOptions,'
      says: "Shouldn't that be `protected` since `RocksDBTimestampedStore` extends `RocksDBStore`?"

## PR #14835 KAFKA-16152 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16152: Fix PlaintextConsumerTest.testStaticConsumerDetectsNewPartitionCreatedAfterRestart (#15419)
  broken HeartbeatRequestManager.java:435  if (!groupInstanceId.equals(sentFields.instanceId)) {
  - [AUTO|RE] HeartbeatRequestManager.java line=None orig=436 side=RIGHT outdated=True -> B[433, 433] dist=2 (line edited later; fuzzy match r=0.94, ctx(4 lines)->433) by lucasbru
      on: "// InstanceId - sent if hasn't changed since the last heartbeat"
      B has: '// InstanceId - only sent if has changed since the last heartbeat'
      says: 'I think in this comment and the similar ones below, you wanted to say `send if it _has_ changed`'
  - [    |  ] HeartbeatRequestManager.java line=None orig=446 side=RIGHT outdated=True -> B[428, 428] dist=7 (line edited later; fuzzy match r=0.67, no ctx) by lianetm
      on: 'if (membershipManager.memberId() != null) {'
      B has: 'data.setMemberId(membershipManager.memberId());'
      says: 'we should check for empty string (`memberId` defaults to empty string and is then updated when received from the coordinator)'
  - [    |  ] HeartbeatRequestManager.java line=None orig=414 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by kirktrue
      on: 'private TreeSet<String> sentTopicPartitions;'
      says: "IMO, we should group all of the 'last sent' attributes in a separate little struct/class, just to keep their relation and their (re-)initializing logic together."

## PR #13760 KAFKA-16319 primary=False approved=True auto=True reanchored=False item=hit
F: KAFKA-16319: Divide DeleteTopics requests by leader node (#15479)
  broken DeleteRecordsHandler.java:82  for (Map.Entry<TopicPartition, RecordsToDelete> entry: recordsToDelete.entrySet()) {
  broken DeleteRecordsHandler.java:83  TopicPartition topicPartition = entry.getKey();
  broken DeleteRecordsHandler.java:90  .setOffset(entry.getValue().beforeOffset()));
  - [AUTO|  ] DeleteRecordsHandler.java line=None orig=91 side=RIGHT outdated=True -> B[94, 94] dist=4 (line edited later; fuzzy match r=0.99, ctx(4 lines)->94) by showuon
      on: '.setTopics(new ArrayList<>(deletionsForTopic.values()));'
      B has: '.setTopics(new ArrayList<>(deletionsForTopic.values()))'
      says: 'Should we set timeout here like before?'
  - [AUTO|  ] DeleteRecordsHandler.java line=None orig=84 side=RIGHT outdated=True -> B[72, 77] dist=5 (text match (1 lines, 15 occurrences, nearest)) by mimaison
      on: '}'
      says: 'Nothing wrong with your logic but we could use `computeIfAbsent` here\r\n```suggestion\r\n            DeleteRecordsRequestData.DeleteRecordsTopic deleteRecords = deletionsForTopic.computeIfAbsent(\r\n                    topicP'
  - [AUTO|  ] DeleteRecordsHandler.java line=None orig=89 side=RIGHT outdated=True -> B[117, 117] dist=27 (line edited later; fuzzy match r=0.60, no ctx) by mimaison
      on: 'System.out.println("Partitions: " + deleteRecords.partitions());'
      B has: 'completed.put(topicPartition, new DeletedRecords(partitionResult.lowWatermark()));'
      says: "Let's remove this debugging statement"

## PR #13267 KAFKA-15915 primary=False approved=True auto=True reanchored=False item=hit
F: KAFKA-15915: Flaky ProducerIdManagerTest error injection fix (#15605)
  broken ProducerIdManager.scala:215  private[transaction] def maybeRequestNextBlock(): Unit = {
  - [AUTO|  ] ProducerIdManager.scala line=None orig=217 side=RIGHT outdated=True -> B[221, 221] dist=6 (text match (2 lines)) by hachikuji
      on: 'requestInFlight.compareAndSet(false, true) ) {'
      says: 'Hmm, this check seems backwards to me. Could we check the backoff deadline first and then use `requestInFlight` to gate the sending of the request? If this thread sends the request successfully, then it can reset the bac'
  - [AUTO|  ] ProducerIdManager.scala line=None orig=213 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'time.sleep(RetryBackoffMs)'
      says: 'Sleeping here will block the request thread. I was thinking instead of sleeping that we could set a backoff deadline and then check if it has been reached. If not, then we break the loop early and return LOAD_IN_PROGRESS'

## PR #14406 KAFKA-16608 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16608 Honour interrupted thread state on KafkaConsumer.poll (#15803)
  broken PrototypeAsyncConsumer.java:943  log.trace("Timeout during fetch", e);
  broken FetchBuffer.java:173  if (timer.isExpired())
  broken FetchBuffer.java:181  throw new InterruptException("Timeout waiting for results from fetching records", e);
  - [    |RE] PrototypeAsyncConsumer.java line=None orig=956 side=RIGHT outdated=True -> B[941, 941] dist=2 (line gone from B; placed after 1 preceding hunk lines) by junrao
      on: 'Queue<CompletedFetch> completedFetches = eventHandler.addAndGet(new FetchEvent(), pollTimer);'
      says: 'I guess the purpose of this code is when there is no pending records, we block until some new records are fetched. However, I am wondering if it achieves the purpose. When processing a FetchEvent, ApplicationProcessor ju'
  - [AUTO|RE] FetchBuffer.java line=None orig=176 side=RIGHT outdated=True -> B[176, 176] dist=3 (line edited later; fuzzy match r=0.99, ctx(4 lines)->176) by junrao
      on: 'if (notEmptyCondition.await(timer.remainingMs(), TimeUnit.MILLISECONDS)) {'
      B has: 'if (!notEmptyCondition.await(timer.remainingMs(), TimeUnit.MILLISECONDS)) {'
      says: '`notEmptyCondition.await` returns false if the waiting time detectably elapsed before return from the method. This seems to be case to break out of the while loop. So, it seems that the `if` test should be reversed.'
  - [    |  ] PrototypeAsyncConsumer.java line=948 orig=947 side=RIGHT outdated=True -> B[948, 948] dist=5 (text match (5 lines)) by junrao
      on: 'return collectFetch();'
      says: 'Could we just return empty here instead of calling collectFetch() again since the caller is in a loop and can call this method to collect fetch again?'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=938 side=RIGHT outdated=True -> B[937, 937] dist=6 (line gone from B; placed after 4 preceding hunk lines) by junrao
      on: "// Attempt to fetch any data. It's OK if we don't have any waiting data here; it's a 'best case' effort. The"
      says: 'The comment seems obsolete since we are not fetching data below.'
  - [    |  ] PrototypeAsyncConsumer.java line=929 orig=944 side=RIGHT outdated=True -> B[929, 929] dist=14 (text match (5 lines)) by junrao
      on: 'if (!cachedSubscriptionHasAllFetchPositions && pollTimeout > retryBackoffMs) {'
      says: '`fetchPosition` is updated in the background thread, right? So, it could change anytime during the `poll` call in the consumer. Do we need the info on `fetchPosition`  to be accurately reflected here?'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=925 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '* @throws KafkaException if the rebalance callback throws exception'
      says: 'Is the rebalance callback called here?'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=355 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '// TODO: Once we implement poll(), clear wakeupTrigger in a finally block: wakeupTrigger.clearActiveTask();'
      says: 'Is that TODO still needed since we implemented `poll` now?'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=681 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '// this.time could be null if an exception occurs in constructor prior to setting the this.time field'
      says: "This is an existing issue, but I don't quite understand this comment. In other places, we just use `time` directly assuming it's never null. "
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=711 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'remainingDurationInTimeout = Math.min(requestTimeoutMs, remainingDurationInTimeout);'
      says: 'Do we need this since closeTimer is already bounded by requestTimeoutMs?'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=716 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '// This is a blocking call bound by the time remaining in closeTimer'
      says: 'We are not really passing in closeTimer below.'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=950 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'fetchBuffer.add(completedFetch);'
      says: 'Hmm, with this logic, there is a short window between `completedFetch` in `fetchResults` and `completedFetch` be added to back to `fetchBuffer`. During this window, `BackgroundThread` could make a `poll` call, see no buf'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=910 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'applicationEventHandler.add(event);'
      says: 'The only useful part of this call is to wake up the ConsumerNetworkThread so that it could prefetch the next data chunk. Perhaps we could make that an explicit call like `applicationEventHandler.wakeup`?'
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=923 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'sendFetches();'
      says: 'This call seems unnecessary. '
  - [    |  ] PrototypeAsyncConsumer.java line=None orig=921 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'applicationEventHandler.wakeup();'
      says: "The way the code is written. We will wake up `applicationEventHandler` whether fetch is empty or not. Perhaps it's simpler to just always call `applicationEventHandler.wakeup()`  after each `fetchCollector.collectFetch(f"

## PR #11781 KAFKA-15018 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-15018: Write connector tombstone offsets to secondary store before primary store (#13801)
  broken ConnectorOffsetBackingStore.java:280  return primaryStore.set(values, (primaryWriteError, ignored) -> {
  broken ConnectorOffsetBackingStore.java:288  secondaryStore.set(values, (secondaryWriteError, ignored2) -> {
  - [AUTO|RE] ConnectorOffsetBackingStore.java line=283 orig=283 side=RIGHT outdated=True -> B[283, 283] dist=3 (text match (5 lines)) by showuon
      on: 'log.trace("Skipping offsets write to secondary store because primary write has failed", primaryWriteError);'
      says: 'Why did we log `trace` to this primary store error, but `warn` to the secondary store error in L290?'

## PR #14118 KAFKA-16577 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16577: New consumer fails with stop within allotted timeout in consumer_test.py system test (#15784)
  broken WakeupTrigger.java:45  active.future().completeExceptionally(new WakeupException());
  broken WakeupTrigger.java:46  return null;
  - [AUTO|RE] WakeupTrigger.java line=None orig=42 side=RIGHT outdated=True -> B[42, 42] dist=3 (line edited later; fuzzy match r=0.98, ctx(4 lines)->42) by junrao
      on: 'return new WakedupFuture();'
      B has: 'return new WakeupFuture();'
      says: 'Do we ever clear a WakedupFuture from pendingTask if no active task is set afterward?'
  - [    |  ] WakeupTrigger.java line=None orig=37 side=RIGHT outdated=True -> B[37, 37] dist=8 (line edited later; fuzzy match r=0.96, no ctx) by junrao
      on: 'If the current task has already been wakedup, do nothing.'
      B has: 'If the current task has already been woken-up, do nothing.'
      says: 'wakedup => wokenUp'
  - [    |  ] WakeupTrigger.java line=None orig=36 side=RIGHT outdated=True -> B[36, 36] dist=9 (line edited later; fuzzy match r=1.00, no ctx) by junrao
      on: 'If there are active taks, complete it with WakeupException, then unset pending task (return null here.'
      B has: 'If there are active tasks, complete it with WakeupException, then unset pending task (return null here.'
      says: 'taks => tasks Also, this method doesn\'t return anything so it\'s weird to have "return null here".'
  - [    |  ] WakeupTrigger.java line=None orig=33 side=RIGHT outdated=True -> B[33, 33] dist=12 (line edited later; fuzzy match r=1.00, ctx(4 lines)->33) by junrao
      on: "Wakeup a pending task.  If there isn't any pending task, return a WakedupFuture, so that the subsequent call"
      B has: "Wakeup a pending task.  If there isn't any pending task, return a WakeupFuture, so that the subsequent call"
      says: 'Indentation. Ditto below.'

## PR #14774 KAFKA-16371 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16371; fix lingering pending commit when handling OFFSET_METADATA_TOO_LARGE (#16072)
  broken GroupMetadataManager.scala:494  group.prepareTxnOffsetCommit(producerId, offsetMetadata)
  broken GroupMetadataManager.scala:496  group.prepareOffsetCommit(offsetMetadata)
  - [AUTO|RE] GroupMetadataManager.scala line=499 orig=519 side=RIGHT outdated=True -> B[499, 499] dist=3 (text match (3 lines)) by hachikuji
      on: 'appendForGroup(group, records, requestLocal, putCacheCallback, verificationGuards)'
      says: 'What error do we expect if the guard check fails during write? '
  - [    |  ] GroupMetadataManager.scala line=None orig=505 side=RIGHT outdated=True -> B[490, 490] dist=4 (line edited later; fuzzy match r=0.66, ctx(4 lines)->490) by hachikuji
      on: 'val verificationGuards = verificationGuard match {'
      B has: 'val verificationGuards = verificationGuard.map(guard => offsetTopicPartition -> guard).toMap'
      says: 'nit: might be able to simplify this? something like this:\r\n```scala\r\nverificationGuard.map(guard => offsetTopicPartition -> guard).toMap\r\n```'

## PR #14690 KAFKA-16639 primary=False approved=False auto=True reanchored=True item=hit
F: KAFKA-16639 Ensure HeartbeatRequestManager generates leave request regardless of in-flight heartbeats. (#16017)
  broken HeartbeatRequestManager.java:172  boolean heartbeatNow = membershipManager.shouldHeartbeatNow() && !heartbeatRequestState.requestInFlight();
  - [AUTO|RE] HeartbeatRequestManager.java line=172 orig=198 side=RIGHT outdated=True -> B[172, 172] dist=0 (text match (2 lines)) by philipnee
      on: 'boolean heartbeatNow = membershipManager.shouldHeartbeatNow() && !heartbeatRequestState.requestInFlight();'
      says: "I'm guessing the idea is we need to ignore the backoff and heartbeat."
  - [    |  ] HeartbeatRequestManager.java line=179 orig=162 side=RIGHT outdated=True -> B[179, 179] dist=7 (text match (5 lines)) by kirktrue
      on: 'membershipManager.onHeartbeatRequestSent();'
      says: 'I\'m probably confused by taking the naming of the `onHeartbeatRequestSent` method too literally, but the request hasn\'t been _sent_, only _enqueued_. Do we need to call this when it\'s really _sent_ or is enqueued "good e'
  - [    |  ] HeartbeatRequestManager.java line=None orig=199 side=RIGHT outdated=True -> B[160, 161] dist=11 (text match (1 lines, 10 occurrences, nearest)) by dajac
      on: '*'
      says: 'nit: We could remove a few empty lines here, I suppose.'
  - [    |  ] HeartbeatRequestManager.java line=None orig=146 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by dajac
      on: 'public void onSubscriptionUpdated() {'
      says: "From an architectural point of view, I wonder if this method and the next one are in the right place. Intuitively, I would have put them into the membership manager directly because they don't interact with the heartbeat"
  - [AUTO|  ] HeartbeatRequestManager.java line=None orig=175 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by dajac
      on: '//  not seem to handle it that way.'
      says: 'Have we reached a conclusion on this one? It seems correct to me to consider it as a no-op if the member is already leaving. However, I was wondering whether we should return a future here that will be completed only whe'

## PR #14127 KAFKA-16105 primary=False approved=True auto=True reanchored=False item=hit
F: KAFKA-16105: Reset read offsets when seeking to beginning in TBRLMM (#15165)
  broken ConsumerTask.java:240  .stream()
  broken ConsumerTask.java:241  .filter(utp -> !utp.isAssigned)
  broken ConsumerTask.java:242  .map(utp -> toRemoteLogPartition(utp.metadataPartition))
  broken ConsumerTask.java:243  .collect(Collectors.toSet());
  - [AUTO|  ] ConsumerTask.java line=None orig=253 side=RIGHT outdated=True -> B[252, 262] dist=9 (line edited later; fuzzy match r=0.79, no ctx) by jeqo
      on: 'clearResourcesForUnassignedUserTopicPartitions(assignedUserTopicIdPartitionsSnapshot);'
      B has: 'clearResourcesForUnassignedUserTopicPartitions(processedAssignmentPartitions);'
      says: '`assignedUserTopicIdPartitionsSnapshot` is iterated 3 times to build similar/same structures. Maybe we can reuse the first iteration to create a set that can be reused after?\r\n\r\n```suggestion\r\n            Set<TopicIdPart'

## PR #11777 KAFKA-16047 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-16047: Use REQUEST_TIMEOUT_MS_CONFIG in AdminClient.fenceProducers (#16151)
  broken KafkaAdminClient.java:4399  FenceProducersHandler handler = new FenceProducersHandler(logContext);
  broken FenceProducersHandler.java:43  LogContext logContext
  broken FenceProducersHandler.java:87  .setTransactionTimeoutMs(1);
  - [AUTO|RE] FenceProducersHandler.java line=None orig=44 side=RIGHT outdated=True -> B[43, 43] dist=0 (text match (5 lines)) by showuon
      on: 'LogContext logContext'
      says: 'nit: indent'
  - [AUTO|RE] FenceProducersHandler.java line=None orig=46 side=RIGHT outdated=True -> B[45, 45] dist=2 (line edited later; fuzzy match r=0.82, ctx(4 lines)->45) by showuon
      on: 'this.log = logContext.logger(DescribeTransactionsHandler.class);'
      B has: 'this.log = logContext.logger(FenceProducersHandler.class);'
      says: 'wrong class name'
  - [    |  ] FenceProducersHandler.java line=81 orig=81 side=RIGHT outdated=True -> B[78, 81] dist=6 (text match (5 lines)) by showuon
      on: '// error handling logic for this handler to accommodate these new errors.'
      says: 'Looks good.'

## PR #16048 KAFKA-16946 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-16946: Utils.getHost/getPort cannot parse SASL_PLAINTEXT://host:port (#16319)
  broken Utils.java:97  private static final Pattern HOST_PORT_PATTERN = Pattern.compile("^(?:[a-zA-Z][a-zA-Z\\d+-.]*://)?\\[?([0-9a-z
  - [AUTO|RE] Utils.java line=None orig=95 side=RIGHT outdated=True -> B[95, 95] dist=2 (line edited later; fuzzy match r=0.97, no ctx) by showuon
      on: '// This matches URIs of formats: host:port and protocol:\\\\host:port'
      B has: '// This matches URIs of formats: host:port and protocol://host:port'
      says: 'nit: Is the comment correct?\r\n`protocol:\\\\host:port` -> ` protocol://host:port` ?'

## PR #6073 KAFKA-16965 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-16965: Throw cause of TimeoutException (#16344)
  broken KafkaProducer.java:985  throw new TimeoutException(
  broken KafkaProducer.java:986  String.format("Topic %s not present in metadata after %d ms.",
  broken KafkaProducer.java:987  topic, maxWaitMs));
  broken KafkaProducer.java:992  throw new TimeoutException(partitionsCount == null ?
  broken KafkaProducer.java:996  partition, topic, partitionsCount, maxWaitMs));
  - [AUTO|RE] KafkaProducer.java line=None orig=994 side=RIGHT outdated=True -> B[986, 986] dist=0 (line edited later; fuzzy match r=0.87, ctx(1 lines)->986) by hachikuji
      on: 'String.format("Partition %d of topic %s not present in metadata after %d ms.",'
      B has: 'String.format("Topic %s not present in metadata after %d ms.",'
      says: 'It may be helpful to have `partitionsCount` in here as well.'
  - [AUTO|RE] KafkaProducer.java line=None orig=984 side=RIGHT outdated=True -> B[990, 990] dist=2 (line gone from B; placed after 1 preceding hunk lines) by hachikuji
      on: 'partitionsCount = cluster.partitionCountForTopic(topic);'
      says: 'Just curious if there was a reason this line was relocated.'
  - [AUTO|  ] KafkaProducer.java line=997 orig=997 side=LEFT outdated=True -> B[1002, 1003] dist=6 (LEFT(removed line) placed after 4 ctx lines) by wicknicks
      on: 'throw new KafkaException('
      says: "don't we need to throw this exception if after waiting for metadata refresh, the request partition is still not available?"
  - [    |  ] KafkaProducer.java line=None orig=973 side=RIGHT outdated=True -> B[976, 976] dist=9 (text match (1 lines)) by hachikuji
      on: 'log.trace("Requesting metadata update for topic {}.", topic);'
      says: 'Perhaps we should mention the partition in this log line?'
  - [AUTO|  ] KafkaProducer.java line=None orig=987 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'throw new TimeoutException("Failed to update metadata after " + maxWaitMs + " ms.");'
      says: 'Can we improve this message to distinguish the possible cases?'
  - [AUTO|  ] KafkaProducer.java line=None orig=991 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'throw new TimeoutException("Failed to update metadata after " + maxWaitMs + " ms.");'
      says: 'nit: can you add the topic to this message as well?'

## PR #14992 KAFKA-17111 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-17111: explicitly register Afterburner module in JsonSerializer and JsonDeserializer (#16565)
  broken JsonConverter.java:248  public JsonConverter(boolean enableModules) {
  broken JsonConverter.java:252  enableModules
  broken JsonConverter.java:262  enableModules
  broken JsonDeserializer.java:54  final boolean enableModules
  broken JsonDeserializer.java:59  if (enableModules) {
  broken JsonDeserializer.java:60  objectMapper.findAndRegisterModules();
  broken JsonSerializer.java:53  final boolean enableModules
  broken JsonSerializer.java:57  if (enableModules) {
  broken JsonSerializer.java:58  objectMapper.findAndRegisterModules();
  - [AUTO|RE] JsonConverter.java line=248 orig=248 side=RIGHT outdated=True -> B[248, 248] dist=0 (text match (1 lines)) by divijvaidya
      on: 'public JsonConverter(boolean enableModules) {'
      says: 'please add a javadoc comment specifying that this ctor is visible only for benchmarking. we add similar comments when we expose a new ctor/method for testing.'
  - [    |RE] JsonConverter.java line=None orig=243 side=RIGHT outdated=True -> B[250, 250] dist=2 (text match (3 lines)) by divijvaidya
      on: 'mkSet(),'
      says: 'nit\r\n\r\nplease maintain original indentation'
  - [    |  ] JsonConverter.java line=None orig=257 side=RIGHT outdated=True -> B[257, 257] dist=5 (text match (5 lines)) by divijvaidya
      on: '// this ensures that the JsonDeserializer maintains full precision on'
      says: 'please follow original indentation. '

## PR #13535 KAFKA-17168 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-17168 The logPrefix of RemoteLogReader/RemoteStorageThreadPool is not propagated correctly (#16642)
  broken RemoteLogReader.java:42  logger = new LogContext() {
  broken RemoteLogReader.java:43  @Override
  broken RemoteLogReader.java:44  public String logPrefix() {
  broken RemoteLogReader.java:45  return "[" + Thread.currentThread().getName() + "]";
  broken RemoteLogReader.java:47  }.logger(RemoteLogReader.class);
  broken RemoteStorageThreadPool.java:38  logger = new LogContext() {
  broken RemoteStorageThreadPool.java:39  @Override
  broken RemoteStorageThreadPool.java:40  public String logPrefix() {
  broken RemoteStorageThreadPool.java:41  return "[" + Thread.currentThread().getName() + "]";
  broken RemoteStorageThreadPool.java:43  }.logger(RemoteStorageThreadPool.class);
  - [AUTO|RE] RemoteStorageThreadPool.java line=40 orig=40 side=RIGHT outdated=False -> B[40, 40] dist=0 (text match (5 lines)) by chia7712,kamalcph
      on: 'public String logPrefix() {'
      says: "@satishd pardon me, why we don't use the constructor to set prefix? the method `logger` does not use the value from override method, and hence the prefix is never propagated to logger.\r\n\r\nI have filed https://issues.apac"
  - [    |  ] RemoteLogReader.java line=None orig=54 side=RIGHT outdated=True -> B[54, 54] dist=7 (line edited later; fuzzy match r=0.78, ctx(4 lines)->54) by showuon
      on: 'logger.debug("Reading remote bytes for {}", fetchInfo.topicPartition);'
      B has: 'logger.debug("Reading records from remote storage for topic partition {}", fetchInfo.topicPartition);'
      says: 'The `remote bytes` is confusing me. How about `Reading [records] from remote storage for {}`?'
  - [    |  ] RemoteLogReader.java line=None orig=30 side=RIGHT outdated=True -> B[29, 29] dist=13 (line edited later; fuzzy match r=1.00, ctx(4 lines)->31) by junrao
      on: ''
      says: 'extra new line'
  - [    |  ] RemoteLogReader.java line=60 orig=60 side=RIGHT outdated=True -> B[60, 60] dist=13 (text match (5 lines)) by Hangleton
      on: '} catch (Exception e) {'
      says: 'Not specific to this code path  but one downside of not propagating interrupt exception from the plugins is that they are logged as exceptions in Kafka server logs. It may be preferable to avoid this by handling these in'

## PR #17192 KAFKA-17543 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-17543: Improve and clarify the error message about generated broker IDs in migration (#17210)
  broken KafkaConfig.scala:850  require(brokerId != -1, "broker id generation is incompatible with migration to ZK. Please disable it before e
  broken KafkaConfig.scala:970  "broker broker.id.generation.enable is incompatible with migration to ZK. Please disable it before enabling mi
  - [AUTO|RE] KafkaConfig.scala line=971 orig=971 side=RIGHT outdated=False -> B[970, 970] dist=0 (text match (5 lines)) by chia7712
      on: '"broker broker.id.generation.enable is incompatible with migration to ZK. Please disable it before enabling mi'
      says: '@cmccabe is this description "migration to zk" correct?'

## PR #16041 KAFKA-17954 primary=False approved=False auto=True reanchored=False item=hit
F: KAFKA-17954: Error getting oldest-iterator-open-since-ms from JMX (#17713)
  broken MeteredKeyValueStore.java:177  (config, now) -> openIterators.isEmpty() ? null : openIterators.first().startTimestamp()
  broken MeteredSessionStore.java:146  (config, now) -> openIterators.isEmpty() ? null : openIterators.first().startTimestamp()
  broken MeteredWindowStore.java:165  (config, now) -> openIterators.isEmpty() ? null : openIterators.first().startTimestamp()
  - [AUTO|  ] MeteredKeyValueStore.java line=None orig=177 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by mjsax
      on: 'openIterators.stream().mapToLong(MeteredIterator::startTimestamp).min().getAsLong()'
      says: "I don't want to over-engineer (given that we can safely assume that the `openIterator` set should be small), but wondering if this is the best implementation?\r\n\r\nIn the end, we only want to track the create ts, not the i"

## PR #17636 KAFKA-18027 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-18027: MINOR: Correct DelayedOperationPurgatory code around adding of an already completed operation (#17842)
  broken DelayedOperationPurgatory.java:150  watchKeys.forEach(key -> watchForOperation(key, operation));
  - [AUTO|RE] DelayedOperationPurgatory.java line=None orig=151 side=RIGHT outdated=True -> B[152, 152] dist=2 (line edited later; fuzzy match r=0.77, ctx(4 lines)->151) by junrao
      on: 'if (!watchKeys.isEmpty()) estimatedTotalOperations.incrementAndGet();'
      B has: 'estimatedTotalOperations.incrementAndGet();'
      says: 'Split into two lines?'
  - [    |  ] DelayedOperationPurgatory.java line=156 orig=156 side=RIGHT outdated=True -> B[156, 156] dist=6 (text match (4 lines)) by apoorvmittal10
      on: ''
      says: 'nit: remove additional line break.'
  - [    |  ] DelayedOperationPurgatory.java line=None orig=231 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '* grab the removeWatchersLock to avoid the operation being added to a removed watcher list'
      says: 'This is an existing issue. removeWatchersLock no longer exists.'

## PR #17684 KAFKA-18128 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-18128 Fix failed test MetadataSchemaCheckerToolTest.testVerifyEvolutionGit in PR (#17996)
  broken CheckerUtils.java:128  static String GetDataFromGit(String filePath, Path gitPath) throws IOException {
  broken CheckerUtils.java:131  Ref head = git.getRepository().getRefDatabase().firstExactRef("refs/heads/trunk");
  broken CheckerUtils.java:144  return new String(loader.getBytes(), "UTF-8");
  broken MetadataSchemaCheckerTool.java:96  while (!rootKafkaDirectory.endsWith("kafka")) {
  broken MetadataSchemaCheckerTool.java:99  throw new RuntimeException("Invalid directory, need to be within the kafka directory");
  broken MetadataSchemaCheckerTool.java:102  String gitContent = GetDataFromGit(filePath, rootKafkaDirectory);
  - [AUTO|RE] CheckerUtils.java line=None orig=132 side=RIGHT outdated=True -> B[128, 128] dist=0 (line edited later; fuzzy match r=0.84, no ctx) by cmccabe
      on: 'static String GetDataFromGit(String fileCheckMetadata) throws IOException {'
      B has: 'static String GetDataFromGit(String filePath, Path gitPath) throws IOException {'
      says: "I don't understand why the parameter is named `fileCheckMetadata`, can you explain?"
  - [AUTO|RE] MetadataSchemaCheckerTool.java line=96 orig=96 side=RIGHT outdated=False -> B[96, 96] dist=0 (text match (5 lines)) by chia7712
      on: 'while (!rootKafkaDirectory.endsWith("kafka")) {'
      says: 'this condition depends on the project folder name. What we\'re actually looking for is the Git folder, so maybe we could change the condition to `while (!new File(rootKafkaDirectory.toFile(), ".git").exists())`, which wou'
  - [    |RE] MetadataSchemaCheckerTool.java line=None orig=110 side=RIGHT outdated=True -> B[104, 104] dist=2 (line gone from B; placed after 1 preceding hunk lines) by cmccabe
      on: 'CheckerUtils.readMessageSpecFromFile(Paths.get("").toAbsolutePath().getParent() + "/metadata/src/main/resource'
      says: "in general I don't understand what the strategy is here for paths. if you are using a relative path, you need to document what directory we need to be in. how are we locating the git repository root?"
  - [AUTO|  ] CheckerUtils.java line=None orig=144 side=RIGHT outdated=True -> B[138, 138] dist=6 (line edited later; fuzzy match r=0.66, ctx(4 lines)->138) by cmccabe
      on: 'treeWalk.setFilter(PathFilter.create(String.valueOf(Paths.get("metadata/src/main/resources/common/metadata/" +'
      B has: 'treeWalk.setFilter(PathFilter.create(String.valueOf(Paths.get(filePath.substring(1)))));'
      says: 'please use a constant for `metadata/src/main/resources/common/metadata`'
  - [    |  ] CheckerUtils.java line=114 orig=112 side=RIGHT outdated=True -> B[114, 114] dist=14 (text match (5 lines)) by cmccabe
      on: 'static MessageSpec readMessageSpecFromString(String contents) {'
      says: "we don't need to create a file to translate a string to a MessageSpec, we can do this directly."

## PR #7887 KAFKA-18021 primary=True approved=True auto=True reanchored=True item=hit
F: KAFKA-18021: Disabled MirrorCheckpointConnector throws RetriableException on task config generation (#18098)
  broken MirrorCheckpointConnector.java:104  if (!config.enabled() || knownConsumerGroups.isEmpty()
  broken MirrorCheckpointConnector.java:105  || config.emitCheckpointsInterval().isNegative()) {
  - [AUTO|RE] MirrorCheckpointConnector.java line=105 orig=105 side=RIGHT outdated=True -> B[105, 105] dist=0 (text match (2 lines)) by mimaison,ryannedolan
      on: '|| config.emitCheckpointsInterval().isNegative()) {'
      says: 'It feels like allowing intervals to be negative interval to disable connectors is not a great pattern. Instead preventing the interval to be negative and relying solely on `enabled()` would have been a better alternative'

## PR #12862 KAFKA-18189 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-18189: CoordinatorRequestManager log message can include incorrect coordinator disconnect time (#18109)
  broken CoordinatorRequestManager.java:127  if (this.coordinator != null) {
  broken CoordinatorRequestManager.java:128  log.info("Group coordinator {} is unavailable or invalid due to cause: {}. "
  broken CoordinatorRequestManager.java:129  + "Rediscovery will be attempted.", this.coordinator, cause);
  broken CoordinatorRequestManager.java:130  this.coordinator = null;
  broken CoordinatorRequestManager.java:136  if (currDisconnectMin > this.totalDisconnectedMin) {
  - [AUTO|RE] CoordinatorRequestManager.java line=128 orig=117 side=RIGHT outdated=True -> B[128, 128] dist=0 (text match (4 lines)) by hachikuji
      on: 'log.info("Group coordinator {} is unavailable or invalid due to cause: {}. "'
      says: 'Info seems fine. It is expected for the coordinator to change over time.'
  - [    |RE] CoordinatorRequestManager.java line=None orig=119 side=RIGHT outdated=True -> B[131, 131] dist=1 (line edited later; fuzzy match r=0.72, ctx(4 lines)->131) by hachikuji
      on: 'timeMarkedUnknownMs = time.milliseconds();'
      B has: 'timeMarkedUnknownMs = currentTimeMs;'
      says: 'Pass `currentTImeMs` as parameter to this method.'
  - [    |  ] CoordinatorRequestManager.java line=None orig=148 side=RIGHT outdated=True -> B[143, 143] dist=7 (line edited later; fuzzy match r=0.61, no ctx) by hachikuji
      on: 'private void handleSuccessFindCoordinatorResponse('
      B has: 'private void onSuccessfulResponse(final FindCoordinatorResponseData.Coordinator coordinator) {'
      says: 'I think we can make these names more concise. The request type is already clear in the context, so we could call this `onSuccessfulResponse` for example.'
  - [    |  ] CoordinatorRequestManager.java line=None orig=102 side=RIGHT outdated=True -> B[115, 115] dist=12 (line gone from B; placed after 1 preceding hunk lines) by hachikuji
      on: 'this.time.timer(requestTimeoutMs),'
      says: 'I think we can centralize request timeout logic inside `NetworkClientDelegate`?'
  - [    |  ] CoordinatorRequestManager.java line=None orig=191 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'long currentTimeMs = time.milliseconds();'
      says: "To be consistent, why don't we pass this through `onResponse`? We can use the `receivedTimeMs` from the `ClientResponse` object."
  - [    |  ] CoordinatorRequestManager.java line=None orig=166 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'final long currentTimeMS) {'
      says: 'nit: `currentTimeMs`?'
  - [    |  ] CoordinatorRequestManager.java line=None orig=265 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: "// TODO: I think there's a case when we want to resend the FindCoordinator when we haven't received"
      says: 'What case is this?'
  - [    |  ] CoordinatorRequestManager.java line=None orig=288 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'return (currentTimeMs - this.lastReceivedMs) >= this.backoffMs;'
      says: 'I think this overflows if `currentTimeMs` is less than `lastReceivedMs`. Could we just write this as this:\r\n```java\r\nreturn remainingBackoffMs(currentTimeMs) > 0;\r\n```'
  - [    |  ] CoordinatorRequestManager.java line=None orig=145 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'final long currentTimeMS) {'
      says: 'nit: `currentTimeMs`?'

## PR #16215 KAFKA-18200 primary=False approved=True auto=True reanchored=True item=hit
F: KAFKA-18200; Handle empty batches in coordinator runtime (#18144)
  broken CoordinatorRuntime.java:899  if (currentBatch != null) {
  - [AUTO|RE] CoordinatorRuntime.java line=899 orig=836 side=RIGHT outdated=True -> B[899, 899] dist=0 (text match (5 lines)) by jeffkbkim,jolshan
      on: 'if (currentBatch != null) {'
      says: 'for my understanding, if we have a batch, the event is added to the batch and will be added to the queue (or not if there is nothing in the queue) when the batch is completed. But if there is no batch we just put it in t'
  - [    |  ] CoordinatorRuntime.java line=None orig=848 side=RIGHT outdated=True -> B[911, 911] dist=12 (line edited later; fuzzy match r=0.98, ctx(4 lines)->911) by jeffkbkim
      on: '// second, then are appended to the opened batch.'
      B has: '// second, they are appended to the opened batch.'
      says: 'nit: they are appended'
  - [    |  ] CoordinatorRuntime.java line=915 orig=852 side=RIGHT outdated=True -> B[914, 915] dist=15 (text match (4 lines)) by jeffkbkim
      on: '// is written before proceeding with it.'
      says: 'To confirm, we want to flush transactional batches immediately to ensure correctness; records from a transactional write may end up in different batches. is this correct?\r\n\r\nalso, when would we hit this case if we do a f'
  - [AUTO|  ] CoordinatorRuntime.java line=None orig=902 side=RIGHT outdated=True -> B[929, 929] dist=30 (line gone from B; placed after 4 preceding hunk lines) by jolshan
      on: 'if (!currentBatch.builder.hasRoomFor(estimatedSize)) {'
      says: "Maybe it's not worth changing, but couldn't we just check if the batch is too big once? If it is then return the error,\r\nThen check if the currentBatch has space and allocate if necessary?"
  - [    |  ] CoordinatorRuntime.java line=None orig=727 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by jolshan
      on: '* Writes the current batch if it is transactional or if it has past the append linger time.'
      says: 'nit: "or if it has passed the append linger time"/"or if its append linger time has passed"'
  - [    |  ] CoordinatorRuntime.java line=None orig=715 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by jeffkbkim,jolshan
      on: '"underlying log. The last write returned " + offset + " while " + currentBatch.nextOffset + " was expected");'
      says: "to confirm, we don't expect this in any case, right?"

## PR #12366 KAFKA-14980 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-14980: Fix MirrorSourceConnector source consumer configuration (#13723)
  broken MirrorConnectorConfig.java:154  result.putAll(Utils.entriesWithPrefix(props, SOURCE_PREFIX));

## PR #13592 KAFKA-14862 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-14862 (HOTFIX): Fix ConcurrentModificationException (#13734)
  broken KStreamImplJoin.java:63  private final Map<TaskId, TimeTracker> tracker = new HashMap<>();

## PR #13927 KAFKA-16097 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-16097: Disable state updater in trunk (#15204)
  broken StreamsConfig.java:1202  return InternalConfig.getBoolean(configs, InternalConfig.STATE_UPDATER_ENABLED, true);

## PR #10921 KAFKA-16055 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-16055: Thread unsafe use of HashMap stored in QueryableStoreProvider#storeProviders (#15121)
  broken QueryableStoreProvider.java:39  this.storeProviders = new HashMap<>();

## PR #13078 KAFKA-16229 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-16229: Fix slow expired producer id deletion (#15324)
  broken ProducerStateManager.java:178  producers.keySet().removeAll(keys);

## PR #14746 KAFKA-16009 primary=True approved=True auto=False reanchored=True item=seeded_miss
F: KAFKA-16009: Fix PlaintextConsumerTest. testMaxPollIntervalMsDelayInRevocation (#15383)
  broken AsyncKafkaConsumer.java:432  wakeupTrigger.setFetchAction(fetchBuffer);
  broken AsyncKafkaConsumer.java:462  wakeupTrigger.clearTask();
  - [    |RE] AsyncKafkaConsumer.java line=None orig=442 side=RIGHT outdated=True -> B[462, 462] dist=0 (line edited later; fuzzy match r=0.90, ctx(4 lines)->462) by lucasbru,philipnee
      on: 'wakeupTrigger.clearActiveTask();'
      B has: 'wakeupTrigger.clearTask();'
      says: "Hmm, I'm not 100% sure we are providing the guarantee stated in the javadoc of the consumer here. \r\n\r\nThis would be: \r\n\r\n```\r\n     * If no thread is blocking in a method which can throw {@link org.apache.kafka.common.err"
  - [    |  ] AsyncKafkaConsumer.java line=None orig=448 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by lucasbru
      on: 'return wakeupTrigger.setActiveTask(wakeupFuture);'
      says: "I had to scratch my head a little bit over this.\r\n\r\nSince we already have the `Wakeupable` interface, I wonder if it wouldn't be cleaner to have a new static subclass:\r\n\r\n```\r\n/** Placeholder for a task that delays wake-"

## PR #15328 KAFKA-16461 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-16461: New consumer fails to consume records in security_test.py system test (#15746)
  broken VerifiableConsumer.java:648  consumerProps.put(ConsumerConfig.GROUP_REMOTE_ASSIGNOR_CONFIG, res.getString("groupRemoteAssignor"));

## PR #16217 KAFKA-16916 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-16916: Fixing error in completing future (#16249)
  broken KafkaAdminClient.java:2329  completeAllExceptionally(topicFutures.values(), exception.getCause());

## PR #15443 KAFKA-17214 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-17214: Add 3.8.0 version to streams system tests (#16728)
  broken StreamsConfig.java:783  UPGRADE_FROM_35 + "\", \"" + UPGRADE_FROM_36 + "\", \"" + UPGRADE_FROM_37 + "(for upgrading from the correspon
  broken UpgradeFromValues.java:42  UPGRADE_FROM_37("3.7");

## PR #17344 KAFKA-18067 primary=True approved=True auto=False reanchored=False item=seeded_miss
F: KAFKA-18067: Kafka Streams can leak Producer client under EOS (#17931)
  broken ActiveTaskCreator.java:125  streamsProducer.resetProducer(producer());

## PR #10942 KAFKA-14571 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14571: Include rack info in ZkMetadataCache.getClusterMetadata (#13073)
  broken ZkMetadataCache.scala:322  nodes.put(listenerName, new Node(broker.id, ep.host, ep.port))

## PR #9418 KAFKA-14540 primary=False approved=False auto=False reanchored=False item=extra
F: KAFKA-14540: Fix DataOutputStreamWritable#writeByteBuffer (#13032)
  broken DataOutputStreamWritable.java:102  out.write(buf.array(), buf.position(), buf.limit());

## PR #8257 KAFKA-13972 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-13972; Ensure replica state deleted after reassignment cancellation (#13107)
  broken ReplicaManager.scala:406  requestLeaderEpoch > currentLeaderEpoch) {

## PR #11940 KAFKA-6793 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-6793: Unused configuration logging appears to be noisy and unnecessary  (#13225)
  broken AbstractConfig.java:385  log.warn("These configurations '{}' were supplied but are not used yet.", unusedkeys);

## PR #12951 KAFKA-14711 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14711: kafaka-metadata-quorum.sh does not honor --command-confi… (#13241)
  broken MetadataQuorumCommand.java:89  File commandConfig = namespace.get("command_config");
  broken MetadataQuorumCommand.java:90  Properties props = new Properties();
  broken MetadataQuorumCommand.java:91  if (commandConfig != null) {
  broken MetadataQuorumCommand.java:92  if (!commandConfig.exists())
  broken MetadataQuorumCommand.java:93  throw new TerseException("Properties file " + commandConfig.getPath() + " does not exists!");
  broken MetadataQuorumCommand.java:95  Utils.loadProps(commandConfig.getPath());

## PR #11780 KAFKA-14727 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14727: Enable periodic offset commits for EOS source tasks (#13262)
  broken AbstractWorkerSourceTask.java:347  if (toSend == null)
  broken ExactlyOnceWorkerSourceTask.java:259  maybeBeginTransaction();
  broken ExactlyOnceWorkerSourceTask.java:382  if (shouldCommit && (transactionOpen || offsetWriter.willFlush())) {
  broken OffsetStorageWriter.java:125  public synchronized boolean willFlush() {
  broken OffsetStorageWriter.java:126  return !data.isEmpty();
  - [    |  ] ExactlyOnceWorkerSourceTask.java line=None orig=307 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji,tombentley
      on: '// which should all be completed by this point'
      says: 'Why should they be completed by this point? I.e. what in the Java memory model guarantees it?'

## PR #13010 KAFKA-14792 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14792: Race condition in LazyIndex.get() (#13359)
  broken LazyIndex.java:172  if (indexWrapper instanceof IndexValue<?>)
  broken LazyIndex.java:173  return ((IndexValue<T>) indexWrapper).index;
  broken LazyIndex.java:174  else if (indexWrapper instanceof IndexFile) {
  broken LazyIndex.java:177  IndexFile indexFile = (IndexFile) indexWrapper;
  broken LazyIndex.java:178  IndexValue<T> indexValue = new IndexValue<>(loadIndex(indexFile.file));
  broken LazyIndex.java:179  indexWrapper = indexValue;
  broken LazyIndex.java:180  return indexValue.index;
  broken LazyIndex.java:184  } else
  broken LazyIndex.java:185  throw new IllegalStateException("Unexpected type for indexWrapper " + indexWrapper.getClass());

## PR #7844 KAFKA-14794 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14794; Decode base64 JSON string (#13363)
  broken MessageUtil.java:139  if (!node.isBinary()) {
  broken MessageUtil.java:140  throw new RuntimeException(about + ": expected Base64-encoded binary data.");
  broken MessageUtil.java:146  throw new RuntimeException(about + ": unable to retrieve Base64-encoded binary data", e);

## PR #12828 KAFKA-14816 primary=True approved=True auto=False reanchored=True item=extra
F: KAFKA-14816: Only load SSL properties when issuing cross-worker requests to HTTPS URLs (#13415)
  broken RestClient.java:60  HttpClient httpClient() {
  broken RestClient.java:61  return new HttpClient(SSLUtils.createClientSideSslContextFactory(config));
  broken RestClient.java:98  HttpClient client = httpClient();
  - [    |RE] RestClient.java line=None orig=52 side=RIGHT outdated=True -> B[61, 61] dist=0 (line edited later; fuzzy match r=0.93, ctx(1 lines)->56) by C0urante,imcdo
      on: 'client = new HttpClient(SSLUtils.createClientSideSslContextFactory(config));'
      B has: 'return new HttpClient(SSLUtils.createClientSideSslContextFactory(config));'
      says: 'I see the note in the description that this should be a lateral change, but that appears to only cover the case of an SSL-configured client being used to make plain HTTP requests.\r\n\r\nWhat about cases where the user has n'
  - [    |  ] RestClient.java line=None orig=46 side=RIGHT outdated=True -> B[50, 50] dist=10 (line edited later; fuzzy match r=0.67, ctx(4 lines)->46) by C0urante
      on: 'public class RestClient implements AutoCloseable {'
      B has: 'public class RestClient {'
      says: "Should we add a note on thread-safety to this class, since we're creating and sharing a single instance per worker?\r\n\r\nAlso, have you checked and verified that this class is actually thread-safe?"
  - [    |  ] RestClient.java line=None orig=75 side=RIGHT outdated=True -> B[111, 115] dist=13 (text match (5 lines)) by C0urante
      on: '}'
      says: 'The signature of `Autocloseable::close` allows us to add a `throws Exception` clause to the method signature, and (AFAICT) the only non-testing call site for this method wraps it in `Utils::closeQuietly`.\r\n\r\nAny reason t'

## PR #12983 KAFKA-14894 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14894: MetadataLoader must call finishSnapshot after loading a snapshot (#13541)
  broken MetadataLoader.java:244  setImage(image).

## PR #12990 KAFKA-14891 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14891: Fix rack-aware range assignor to assign co-partitioned subsets (#13539)
  broken RangeAssignor.java:176  assignCoPartitionedWithRackMatching(consumers, numPartitions, states, assignment);
  - [    |  ] RangeAssignor.java line=104 orig=104 side=LEFT outdated=True -> B[165, 166] dist=10 (LEFT(removed line) placed after 2 ctx lines) by dajac
      on: 'Collections.sort(consumersForTopic);'
      says: '@rajinisivaram I am trying to understand how we preserve the member order in the new algorithm. I am actually not sure that we preserve this property. It is important for when static member id are defined. Could we add a'
  - [    |  ] RangeAssignor.java line=None orig=161 side=RIGHT outdated=True -> B[160, 162] dist=14 (text match (1 lines, 2 occurrences, nearest)) by dajac
      on: '.collect(Collectors.toList());'
      says: "nit: I was wondering if we should directly limit based on `assignmentState.maxAssignable(consumer)` at this stage. For large groups with a large number of partitions, we don't really have to generate the full list as we "
  - [    |  ] RangeAssignor.java line=None orig=192 side=RIGHT outdated=True -> B[191, 191] dist=15 (line edited later; fuzzy match r=0.92, ctx(4 lines)->191) by dajac
      on: 'List<String> remainingConsumers = new LinkedList<>(consumers.keySet());'
      B has: 'Set<String> remainingConsumers = new LinkedHashSet<>(consumers.keySet());'
      says: 'nit: Should we also use a set here as we remove the selected consumer from it?'

## PR #11151 KAFKA-14054 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-14054: Handle TimeoutException gracefully (#13534)
  broken StreamTask.java:1179  } catch (final TimeoutException error) {
  broken StreamTask.java:1185  throw new IllegalStateException(error);
  - [    |  ] StreamTask.java line=None orig=1174 side=RIGHT outdated=True -> B[1174, 1174] dist=5 (line edited later; fuzzy match r=0.62, ctx(4 lines)->1174) by vvcephei
      on: '// more than 1 it means there are skipped offsets'
      B has: '// more than 1 it means there are control records, which the consumer skips over silently'
      says: '"skipped offsets" sounds scary. How about "control records, which the consumer skips over silently"?'

## PR #12998 KAFKA-15007 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15007: Use the correct MetadataVersion in MetadataPropagator (#13732)
  broken MigrationPropagator.scala:38  @volatile private var metadataVersion = MetadataVersion.IBP_3_4_IV0
  broken MigrationPropagator.scala:51  () => metadataVersion,
  broken MigrationPropagator.scala:205  override def setMetadataVersion(newMetadataVersion: MetadataVersion): Unit = {
  broken MigrationPropagator.scala:206  metadataVersion = newMetadataVersion
  broken KRaftMigrationDriver.java:479  if (delta.featuresDelta() != null) {
  broken KRaftMigrationDriver.java:480  propagator.setMetadataVersion(image.features().metadataVersion());
  broken LegacyPropagator.java:39  void setMetadataVersion(MetadataVersion metadataVersion);

## PR #13461 KAFKA-15017 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15017 Fix snapshot load in dual write mode for ClientQuotas and SCRAM  (#13757)
  broken KRaftMigrationZkWriter.java:270  Map<String, Double> quotaMap = clientQuotasImage.entities().get(entity).quotaMap();

## PR #10610 KAFKA-14863 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-14863: Hide plugins with invalid constructors during plugin discovery (#13467)
  broken DelegatingClassLoader.java:392  return Connector.class.isAssignableFrom(pluginKlass) ?
  broken DelegatingClassLoader.java:393  versionFor(pluginKlass.getDeclaredConstructor().newInstance()) : UNDEFINED_VERSION;

## PR #13465 KAFKA-15059 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15059: Remove pending rebalance check when fencing zombie source connector tasks (#13819)
  broken DistributedHerder.java:1247  if (checkRebalanceNeeded(callback))
  broken DistributedHerder.java:1248  return;
  - [    |  ] DistributedHerder.java line=None orig=1552 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by C0urante
      on: '}).call();'
      says: 'This is a little odd... could we have a method to synchronously do a round of zombie fencing and invoke that directly here (moving the callback logic to after that invocation)?'

## PR #13735 KAFKA-15149 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15149: Fix handling of new partitions in dual-write mode (#13968)
  broken KRaftMigrationZkWriter.java:294  Map<Integer, PartitionRegistration> newPartitions = topicDelta.newPartitions();
  broken KRaftMigrationZkWriter.java:295  Map<Integer, PartitionRegistration> changedPartitions = topicDelta.partitionChanges();
  - [    |  ] KRaftMigrationZkWriter.java line=None orig=249 side=RIGHT outdated=True -> B[301, 301] dist=6 (line edited later; fuzzy match r=0.84, ctx(2 lines)->301) by mumrah
      on: 'Collections.singletonMap(topicDelta.name(), topicDelta.partitionChanges()),'
      B has: 'Collections.singletonMap(topicDelta.name(), newPartitions),'
      says: 'Should this be passing `newPartitions` to `createTopicPartitions`?'
  - [    |  ] KRaftMigrationZkWriter.java line=None orig=258 side=RIGHT outdated=True -> B[307, 307] dist=12 (line edited later; fuzzy match r=0.96, ctx(1 lines)->306) by mumrah
      on: 'Map<Integer, PartitionRegistration> finalChangedPartitions = changedPartitions;'
      B has: 'final Map<Integer, PartitionRegistration> finalChangedPartitions = changedPartitions;'
      says: 'Do we need this variable?'

## PR #13821 KAFKA-15162 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15162: Reflectively find plugins in parent ClassLoaders that aren't on the classpath (#13977)
  broken PluginUtils.java:353  URL[] classpathUrls = ClasspathHelper.forJavaClassPath().toArray(new URL[0]);
  broken PluginUtils.java:354  pluginSources.add(new PluginSource(null, classLoader.getParent(), classpathUrls));

## PR #12715 KAFKA-14712 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-14712: Produce correct error msg with correct metadataversion (#13773)
  broken ImageWriterOptions.java:58  return new ImageWriterOptions(metadataVersion, lossHandler);
  broken ImageWriterOptions.java:67  Consumer<UnwritableMetadataException> lossHandler
  broken ImageWriterOptions.java:78  lossHandler.accept(new UnwritableMetadataException(metadataVersion, loss));

## PR #9032 KAFKA-15243 primary=False approved=False auto=False reanchored=False item=extra
F: KAFKA-15243: Set decoded user names to DescribeUserScramCredentialsResponse (#14094)
  broken AdminManager.scala:1040  case (user, properties) => addToResultsIfHasScramCredential(user, properties) }
  - [    |  ] AdminManager.scala line=None orig=1007 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by cmccabe
      on: 'if (users.isEmpty)'
      says: 'It would be good to avoid confusing empty with null.  Why not use Option[Seq[String]]'
  - [    |  ] AdminManager.scala line=None orig=1018 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rajinisivaram
      on: 'users.get.foreach { user => addToResults(user, adminZkClient.fetchEntityConfig(ConfigType.User, Sanitizer.sani'
      says: 'should we catch exception?'
  - [    |  ] AdminManager.scala line=None orig=1050 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rajinisivaram
      on: '.setErrorCode(Errors.INVALID_REQUEST.code).setErrorMessage("Unknown SCRAM mechanism or too few iterations")))'
      says: "Can't we return an exception message that says exactly why, instead of `x or y`"
  - [    |  ] AdminManager.scala line=None orig=1045 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rajinisivaram
      on: 'InternalScramMechanism.forMechanismName(publicScramMechanism.getMechanismName).minIterations > upsertion.itera'
      says: "Shouldn't we also limit the max value for iterations?"
  - [    |  ] AdminManager.scala line=None orig=1045 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rajinisivaram
      on: 'InternalScramMechanism.forMechanismName(publicScramMechanism.getMechanismName).minIterations > upsertion.itera'
      says: "Shouldn't we also limit the max value for iterations?"

## PR #9901 KAFKA-15271 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15271: Historicalterator can exposes elements that are too new (#14125)
  broken SnapshottableHashTable.java:257  if (BaseHashTable.findSlot(object, topTier.length) == slot) {
  broken SnapshottableHashTable.java:258  ready.add(object);
  - [    |  ] SnapshottableHashTable.java line=None orig=226 side=RIGHT outdated=True -> B[252, 252] dist=5 (text match (3 lines)) by junrao
      on: 'int shift = Integer.numberOfLeadingZeros(deltaTable.baseElements().length) -'
      says: '> The top tier will always be at least as big as the lower tiers. The reason is because an element only ends up in a lower tier if it first exists in the top tier and then is deleted. Since the top tier never shrinks, on'
  - [    |  ] SnapshottableHashTable.java line=247 orig=243 side=RIGHT outdated=True -> B[247, 247] dist=10 (text match (5 lines)) by junrao
      on: 'while (iterator.hasNext()) {'
      says: "It seems that we don't need to do the while loop. "

## PR #10931 KAFKA-15220 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15220: Do not returned fenced brokers from getAliveBrokerNode (#14050)
  broken KRaftMetadataCache.scala:208  Option(_currentImage.cluster().broker(brokerId)).

## PR #14208 KAFKA-15389 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15389: Don't publish until we have replayed at least one record (#14282)
  broken MetadataLoader.java:215  this.batchLoader.resetToImage(this.image);
  broken MetadataLoader.java:390  maybePublishMetadata(delta, image, manifest);

## PR #9984 KAFKA-15429 primary=True approved=True auto=False reanchored=True item=extra
F: KAFKA-15429: catch+log errors from unsubscribe in streamthread shutdown (#14325)
  broken StreamThread.java:1079  if (leaveGroupRequested.get()) {
  broken StreamThread.java:1080  mainConsumer.unsubscribe();
  - [    |RE] StreamThread.java line=None orig=1093 side=RIGHT outdated=True -> B[1080, 1080] dist=0 (text match (1 lines, 2 occurrences, nearest)) by cadonna
      on: 'mainConsumer.unsubscribe();'
      says: 'It is illegal to unsubscribe a closed consumer.'
  - [    |  ] StreamThread.java line=None orig=617 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by ableegoldman
      on: 'timeoutMs = Long.MAX_VALUE;'
      says: 'We definitely shouldn\'t modify the passed in timeout like this -- a user should be able to pass in `0` to mean "don\'t block at all". Mysteriously blocking forever when they do so would be pretty weird'
  - [    |  ] StreamThread.java line=None orig=1166 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by cadonna
      on: 'return mainConsumer.groupMetadata().groupInstanceId().orElse("");'
      says: 'I would do it the same way.'

## PR #13226 KAFKA-15552 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-15552 Fix Producer ID ZK migration (#14506)
  broken ZkMigrationClient.scala:209  .setNextProducerId(producerIdBlock.firstProducerId()), 0.toShort)).asJava)

## PR #14558 KAFKA-15704 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15704: Set missing ZkMigrationReady field on ControllerRegistrationRequest
  broken ControllerRegistrationManager.scala:227  setListeners(listenerInfo.toControllerRegistrationRequest)

## PR #9401 KAFKA-15771 primary=False approved=True auto=False reanchored=False item=extra
F:  KAFKA-15771: fix concurrency bug in ProduceRequest#partitionSizes() (#14674)
  broken ProduceRequest.java:144  partitionSizes = new HashMap<>();
  broken ProduceRequest.java:147  partitionSizes.compute(new TopicPartition(topicData.name(), partitionData.index()),
  - [    |  ] ProduceRequest.java line=None orig=169 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'hasIdempotentRecords = hasIdempotentRecords || entry.hasProducerId();'
      says: 'Would it make sense to move this to the builder where we are already doing a pass over the partitions?'
  - [    |  ] ProduceRequest.java line=None orig=110 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by hachikuji
      on: 'List<ProduceRequestData.TopicProduceData> tpd = partitionRecords'
      says: 'I wonder if we would get any benefit computing `partitionSizes` during this pass. '
  - [    |  ] ProduceRequest.java line=None orig=110 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by dajac
      on: 'List<ProduceRequestData.TopicProduceData> tpd = partitionRecords'
      says: 'I wonder if we could avoid all of this by requesting the `Sender` to create `TopicProduceData` directly. It seems that the `Sender` creates `partitionRecords` right before calling the builder: https://github.com/apache/k'
  - [    |  ] ProduceRequest.java line=None orig=242 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by dajac
      on: '.setThrottleTimeMs(throttleTimeMs));'
      says: 'It seems that we could create `ProduceResponseData` based on `data`. This avoids the cost of the group-by operation and the cost of constructing `partitionSizes`. That should bring the benchmark inline with what we had b'

## PR #12561 KAFKA-15693 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15693: Immediately reassign lost connectors and tasks when scheduled rebalance delay is disabled (#14647)
  broken IncrementalCooperativeAssignor.java:340  .addConnectors(created.connectors())
  broken IncrementalCooperativeAssignor.java:341  .addTasks(created.tasks())
  broken IncrementalCooperativeAssignor.java:342  .addConnectors(lostAssignmentsToReassign.connectors())
  broken IncrementalCooperativeAssignor.java:343  .addTasks(lostAssignmentsToReassign.tasks())
  broken IncrementalCooperativeAssignor.java:463  lostAssignmentsToReassign.addConnectors(lostAssignments.connectors());
  broken IncrementalCooperativeAssignor.java:464  lostAssignmentsToReassign.addTasks(lostAssignments.tasks());
  broken IncrementalCooperativeAssignor.java:501  lostAssignmentsToReassign.addConnectors(lostAssignments.connectors());
  broken IncrementalCooperativeAssignor.java:502  lostAssignmentsToReassign.addTasks(lostAssignments.tasks());
  broken IncrementalCooperativeAssignor.java:843  .addConnectors(assignment.connectors())
  broken IncrementalCooperativeAssignor.java:844  .addTasks(assignment.tasks())
  - [    |  ] IncrementalCooperativeAssignor.java line=507 orig=560 side=RIGHT outdated=True -> B[507, 507] dist=5 (text match (5 lines)) by showuon
      on: 'revokedInPrevious = false;'
      says: 'Should we also reset `numSuccessiveRevokingRebalances = 0;`? Otherwise, after another successive revoking, the exponential backoff will increase immediately, right?'
  - [    |  ] IncrementalCooperativeAssignor.java line=None orig=336 side=RIGHT outdated=True -> B[334, 334] dist=6 (line gone from B; placed after 3 preceding hunk lines) by C0urante
      on: 'log.debug("Connector and task to revoke assignments: {}", toRevoke);'
      says: "Why only log this in the `else` branch? Isn't it applicable in both cases?"
  - [    |  ] IncrementalCooperativeAssignor.java line=None orig=295 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by showuon
      on: 'log.debug("Can leader revoke tasks in this assignment? {} (delay: {})", delay == 0, delay);'
      says: 'Since we don\'t have `canRevoke` now, I think we should rephrase this sentence. ex:\r\n```java\r\nif (delay > 0)  \r\n    log.debug("Delaying {}ms for revoking tasks.");\r\n```\r\nWDYT?'
  - [    |  ] IncrementalCooperativeAssignor.java line=None orig=616 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by showuon
      on: '// newWorkersNum = 0 when all workers have non-zero load.'
      says: 'newWorkersNum =[=] 0 ?'
  - [    |  ] IncrementalCooperativeAssignor.java line=None orig=317 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by showuon
      on: 'time.sleep(processAfter); // Is it a good idea to sleep?'
      says: "No, we can't sleep during the rebalance process. If there are some new tasks/connectors needed to distribute to workers, it'll be delayed for `processAfter` ms. I think we should use the existing `delay`/`scheduledRebala"

## PR #13561 KAFKA-15802 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15802: Validate remote segment state before fetching index (#14727) (#14759)
  broken RemoteLogManager.java:510  if (rlsMetadata.maxTimestampMs() >= timestamp && rlsMetadata.endOffset() >= startingOffset &&
  broken RemoteLogManager.java:511  isRemoteSegmentWithinLeaderEpochs(rlsMetadata, unifiedLog.logEndOffset(), epochWithOffsets)) {
  - [    |  ] RemoteLogManager.java line=None orig=766 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by Hangleton,divijvaidya
      on: 'if (segmentMetadata.endOffset() < log.localLogStartOffset()) {'
      says: 'The current logic may cause deletion of more data than anticipated.\r\n\r\nThis is because it is possible to have remote segments satisfying this condition which are not part of the current leadership epoch chain. Calculatio'
  - [    |  ] RemoteLogManager.java line=None orig=842 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: 'Iterator<RemoteLogSegmentMetadata> segmentsIterator = remoteLogMetadataManager.listRemoteLogSegments(topicIdPa'
      says: 'we are only interested in segments in state COPY_SEGMENT_FINISHED or DELETE_SEGMENT_STARTED here. Right? (DELETE_SEGMENT_STARTED to clean up any stragglers)\r\n\r\nCan we make this more explicit by filtering on them?'
  - [    |  ] RemoteLogManager.java line=None orig=678 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: '// 2) To remove the unreferenced segments.'
      says: 'Unreferenced segments are not only the ones which have a lower epoch that earliest known epoch, they could also be ones which have an epoch that is not part of active epoch chain. How are we handling that?'
  - [    |  ] RemoteLogManager.java line=None orig=826 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: '// These values can be cached and updated in RLMTask for this topic partition without computing in each'
      says: 'I would appreciate your response on https://lists.apache.org/thread/pc6x3xr4b8y84g43dcbdzh170kb5oz1v where we discussed that even with caching mechanism, warm up of the cache is going to slow down the copying. I agree th'
  - [    |  ] RemoteLogManager.java line=None orig=803 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by Hangleton
      on: 'if (leaderEpochCache.earliestEntry().isPresent()) {'
      says: "Hmm, I don't think it is enough to evict the data for epochs < than the current leader's smallest epoch. With unclean leader election, it is possible to have divergence in-between a log prefix and suffix shared by two re"
  - [    |  ] RemoteLogManager.java line=None orig=597 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya,showuon
      on: 'unifiedLogOptional.get().updateHighestOffsetInRemoteStorage(offset);'
      says: "We might need to add logs here to describe why we need to update highest offset in remote storage for followers. I think that's for fetch from follower replica feature, right?"
  - [    |  ] RemoteLogManager.java line=None orig=842 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'Iterator<RemoteLogSegmentMetadata> segmentsIterator = remoteLogMetadataManager.listRemoteLogSegments(topicIdPa'
      says: 'Are we iterating the same remote segment multiple times since a segment could have multiple epochs?'
  - [    |  ] RemoteLogManager.java line=None orig=676 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '// 1) When there are offline partitions and a new replica with empty disk is brought as leader, then the'
      says: 'Hmm, not sure that I follow the comment.'
  - [    |  ] RemoteLogManager.java line=None orig=862 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by showuon
      on: '// Remove the remote log segments whose segment-leader-epochs are lesser than the earliest-epoch known'
      says: 'nit: less than'
  - [    |  ] RemoteLogManager.java line=None orig=837 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: 'totalSizeEarlierToLocalLogStartOffset += segmentMetadata.segmentSizeInBytes();'
      says: "Let's say there is a remote segment with startOffset 100 and endOffset 200. If the localLogStartOffset is 150, we exclude the remote segment. This means that we are undercounting the size, right?"
  - [    |  ] RemoteLogManager.java line=None orig=862 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '// Remove the remote log segments whose segment-leader-epochs are lesser than the earliest-epoch known'
      says: 'Hmm, why do we need a separate retention based on leader epochs? Is that not already covered by size/time/startOffset based retention?'
  - [    |  ] RemoteLogManager.java line=None orig=676 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: 'return remainingBreachedSize >= 0;'
      says: 'we need to restore the original value of remainingBreachedSize when remainingBreachedSize < 0?\r\n\r\nMay I suggest re-writing this entire predicate here as:\r\n```\r\nlong segmentSize = metadata.segmentSizeInBytes()\r\nremainingB'
  - [    |  ] RemoteLogManager.java line=None orig=779 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: 'if (checkSizeRetention && segmentMetadata.endOffset() < log.localLogStartOffset()) {'
      says: 'We are assuming that the state of local log will remain same from this point to the time we use the information computed here (i.e. totalSizeEarlierToLocalLogStartOffset ) to delete the segments. But that is not true sin'
  - [    |  ] RemoteLogManager.java line=None orig=842 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by divijvaidya
      on: 'Iterator<RemoteLogSegmentMetadata> segmentsIterator = remoteLogMetadataManager.listRemoteLogSegments(topicIdPa'
      says: 'Sorry, I am a bit confused here. Earlier in the comment https://github.com/apache/kafka/pull/13561#discussion_r1181526976 you mentioned that retention size/time configuration applies across all epochs. i.e. if I say rete'
  - [    |  ] RemoteLogManager.java line=None orig=1374 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by jeqo
      on: 'throw new IllegalArgumentException("retentionSize must be greater than remainingBreachedSize");'
      says: '```suggestion\r\n                throw new IllegalArgumentException("retentionSize [" + retentionSize + "] must be greater than remainingBreachedSize [" + remainingBreachedSize + "]");\r\n\r\n```'
  - [    |  ] RemoteLogManager.java line=None orig=1389 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by jeqo
      on: 'throw new IllegalArgumentException("retentionMs must be greater than cleanupUntilMs");'
      says: '```suggestion\r\n                throw new IllegalArgumentException("retentionMs [" + retentionMs + "] must be greater than cleanupUntilMs [" + cleanupUntilMs + "]");\r\n```'

## PR #12965 KAFKA-15819 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15819: KafkaServer.shutdown should free KafkaRaftManager (#14751)
  broken KafkaServer.scala:356  val raftManager = new KafkaRaftManager[ApiMessageAndVersion](
  - [    |  ] KafkaServer.scala line=None orig=87 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by cmccabe
      on: 'def zkClient(name: String, time: Time, config: KafkaConfig, zkClientConfig: ZKClientConfig): KafkaZkClient = {'
      says: 'Hmm. Maybe I\'m missing something, but I don\'t see any relationship with `KafkaServer`. Why put this in `KafkaServer.scala`? Can this be a `static` function in `KafkaZkClient.scala`? (aka "function on `object KafkaZkClien'
  - [    |  ] KafkaServer.scala line=None orig=92 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by mimaison
      on: 'throw new java.lang.SecurityException(s"${KafkaConfig.ZkEnableSecureAclsProp} is true, but ZooKeeper client TL'
      says: "It's missing curly brackets around some variables so this would not print them correctly"

## PR #14628 KAFKA-15904 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15904: Only add directory.id to meta.properties when migrating or in kraft mode
  broken KafkaServer.scala:284  builder.setDirectoryId(copier.generateValidDirectoryId())
  - [    |  ] KafkaServer.scala line=None orig=288 side=RIGHT outdated=True -> B[293, 293] dist=9 (line edited later; fuzzy match r=0.77, ctx(4 lines)->289) by pprovenzano
      on: 'copier.writeLogDirChanges((logDir, e) => {'
      B has: 'copier.setWriteErrorHandler((logDir, e) => {'
      says: "Need to create the directory if it doesn't exist. Here is some code I took from LogManager.\r\n\r\n```\r\ndiff --git a/core/src/main/scala/kafka/server/KafkaServer.scala b/core/src/main/scala/kafka/server/KafkaServer.scala\r\nin"

## PR #14912 KAFKA-15986 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15986: Fix integration test failures (#14964)
  broken AsyncKafkaConsumer.java:1285  cachedSubscriptionHasAllFetchPositions = subscriptions.hasAllFetchPositions();
  broken AsyncKafkaConsumer.java:1286  if (cachedSubscriptionHasAllFetchPositions) return true;

## PR #9769 KAFKA-15373 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-15373: fix exception thrown in Admin#describeTopics for unknown ID (#14599)
  broken KafkaAdminClient.java:2030  future.completeExceptionally(new InvalidTopicException("TopicId " + topicId + " not found."));
  - [    |  ] KafkaAdminClient.java line=2041 orig=2041 side=RIGHT outdated=True -> B[2041, 2041] dist=11 (text match (1 lines, 2 occurrences, nearest)) by rajinisivaram
      on: 'future.complete(topicDescription);'
      says: 'Could we move the code shared between `describeTopics` and `describeTopicsWithIds` to a common private method?'

## PR #11449 KAFKA-16083 primary=True approved=False auto=False reanchored=False item=extra
F: KAFKA-16083: Exclude throttle time when expiring inflight requests on a connection (#15130)
  broken InFlightRequests.java:161  if (request.timeElapsedSinceSendMs(now) > request.requestTimeoutMs)
  broken NetworkClient.java:336  "(elapsed time since creation: {}ms, elapsed time since send: {}ms, request timeout: {}ms): {}",
  broken NetworkClient.java:339  request.requestTimeoutMs, request.request);
  broken NetworkClient.java:342  "(elapsed time since creation: {}ms, elapsed time since send: {}ms, request timeout: {}ms)",
  broken NetworkClient.java:345  request.requestTimeoutMs);
  - [    |  ] NetworkClient.java line=None orig=322 side=RIGHT outdated=True -> B[324, 324] dist=12 (line edited later; fuzzy match r=0.73, no ctx) by guozhangwang
      on: 'log.info("Client requested disconnect from node {} (invoking callbacks for in-flight requests)", nodeId);'
      B has: 'log.info("Client requested disconnect from node {}", nodeId);'
      says: 'It seems we only have two types of callers for this: 1) admin-client proactively disconnecting, where the caller always log an info explaining why, 2) consumer-client async disconnect the coordinator.\r\n\r\nIf our target is'
  - [    |  ] NetworkClient.java line=None orig=324 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by dajac
      on: 'log.info("Manually disconnected from {}. Aborted in-flight requests: {}.", nodeId, inFlightRequests);'
      says: 'Should we log only the in-flight requests of the node? It seems that this would log them for all nodes.'

## PR #14881 KAFKA-16131 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16131: Only update directoryIds if the metadata version supports DirectoryAssignment (#15197)
  broken ReplicaManager.scala:2590  localChanges.directoryIds.forEach(maybeUpdateTopicAssignment)
  - [    |  ] ReplicaManager.scala line=None orig=2652 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by soarez
      on: 'maybeUpdateTopicAssignment(partition, partitionDirectoryId)'
      says: "I think we should only call this if `localChanges.leaders` or `localChanges.followers` aren't empty, otherwise we can get duplicate assignment requests."
  - [    |  ] ReplicaManager.scala line=None orig=2605 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by soarez
      on: 'Option(newImage.topics().getPartition(info.topicId(), partition.partitionId)).map(_.directory(localBrokerId))'
      says: 'Maybe we can default this to MIGRATING instead of an Option?\r\n\r\n'

## PR #14557 KAFKA-16203 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16203: Fix bug on auto-commit empty offsets blocking inflight (#15282)
  broken CommitRequestManager.java:220  CompletableFuture<Void> result = addOffsetCommitRequest(offsets, expirationTimeMs, retryOnStaleEpoch)
  broken CommitRequestManager.java:221  .whenComplete(autoCommitCallback(offsets));
  - [    |  ] CommitRequestManager.java line=None orig=197 side=RIGHT outdated=True -> B[211, 211] dist=9 (line edited later; fuzzy match r=0.60, ctx(4 lines)->217) by lucasbru
      on: 'log.debug("Skipping auto-commit, remaining time {}", autocommit.timer.remainingMs());'
      B has: 'log.debug("Skipping auto-commit because auto-commit config is not enabled.");'
      says: 'This is run in every iteration of `poll`, so we should make this a `trace` log message'
  - [    |  ] CommitRequestManager.java line=None orig=190 side=RIGHT outdated=True -> B[210, 210] dist=10 (line edited later; fuzzy match r=0.71, no ctx) by lucasbru
      on: 'if (!autoCommitState.isPresent()) {'
      B has: 'if (!autoCommitEnabled()) {'
      says: 'could use `autoCommitEnabled`'
  - [    |  ] CommitRequestManager.java line=None orig=606 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by kirktrue
      on: '" " + error.message()));'
      says: 'IMO I would just leave it on one line 🤷\u200d♂️ '
  - [    |  ] CommitRequestManager.java line=None orig=670 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by kirktrue
      on: 'abstract String requestName();'
      says: 'It appears as though the request "name" is just the string-ified version of the `ApiKeys` value. Any reason to obscure it as a generic string?\r\n\r\n```suggestion\r\n        abstract ApiKeys requestedApi();\r\n```'
  - [    |  ] CommitRequestManager.java line=None orig=842 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by kirktrue
      on: '", memberEpoch=" + (memberEpoch.isPresent() ? memberEpoch.get() : "undefined") +'
      says: 'What about this:\r\n\r\n```suggestion\r\n                    ", memberEpoch=" + memberEpoch.orElse("undefined") +\r\n```\r\n\r\nActually, it\'s similar to what is done above that line.'
  - [    |  ] CommitRequestManager.java line=None orig=544 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by lucasbru
      on: 'if (!requestTimer.isPresent() || requestTimer.get().isExpired()) {'
      says: 'Do you ever update the requestTimer with the currentTime? This would be a good opportunity to do it.'
  - [    |  ] CommitRequestManager.java line=None orig=560 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by lucasbru
      on: 'void expire() {'
      says: 'Could be private'
  - [    |  ] CommitRequestManager.java line=None orig=991 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by dajac
      on: 'unsentOffsetCommits.removeAll(expiredRequests);'
      says: 'This seems inefficient. Would it be better to use an iterator and to remove with it?'

## PR #15007 KAFKA-16216 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-16216: Reduce batch size for initial metadata load during ZK migration
  broken KRaftMigrationDriver.java:93  final static int MIGRATION_MIN_BATCH_SIZE = 1_000;
  broken KRaftMigrationDriver.java:671  }, MIGRATION_MIN_BATCH_SIZE);
  - [    |  ] KRaftMigrationDriver.java line=662 orig=662 side=RIGHT outdated=True -> B[662, 662] dist=9 (text match (5 lines)) by jsancio
      on: 'FutureUtils.waitWithLogging(KRaftMigrationDriver.this.log, "",'
      says: "In general, Kafka should avoid blocking on a CompletableFuture. This can be avoided by using `CompletableFuture::thenCompose` or better yet `concurrent.Flow` since the `CompletableFuture` doesn't return an interesting va"
  - [    |  ] KRaftMigrationDriver.java line=660 orig=660 side=RIGHT outdated=True -> B[660, 660] dist=11 (text match (5 lines)) by hachikuji,jsancio
      on: 'CompletableFuture<?> future = zkRecordConsumer.acceptBatch(batch);'
      says: 'Does the consumer here have any expectation on atomicity of the records? I am trying to figure out how the batching applies at the raft layer. Would you expect the batches to be preserved in the log?'

## PR #14937 KAFKA-16167 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16167: Disable wakeups during autocommit on close (#15445)
  broken AsyncKafkaConsumer.java:1250  maybeAutoCommitSync(autoCommitEnabled, timer, firstException);
  broken AsyncKafkaConsumer.java:1264  final Timer timer,
  broken AsyncKafkaConsumer.java:1265  final AtomicReference<Throwable> firstException) {
  - [    |  ] AsyncKafkaConsumer.java line=None orig=1131 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by lucasbru
      on: 'private CompletableFuture<Void> onLeavePrepare() {'
      says: 'not sure if that is the best name to describe what it does'

## PR #13487 KAFKA-16209 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16209 : fetchSnapshot might return null if topic is created before v2.8 (#15444)
  broken ProducerStateManager.java:563  return Optional.of(snapshots.get(offset)).map(x -> x.file());

## PR #14149 KAFKA-15964 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-15964: fix flaky StreamsAssignmentScaleTest (#15485)
  broken StreamsPartitionAssignor.java:631  clientStates.values().stream().map(ClientState::capacity).reduce(Integer::sum),
  - [    |  ] StreamsPartitionAssignor.java line=None orig=636 side=RIGHT outdated=True -> B[643, 643] dist=12 (line edited later; fuzzy match r=0.64, ctx(4 lines)->643) by guozhangwang
      on: 'allTasks.removeAll(statefulTasks));'
      B has: 'allTasks.stream().filter(t -> !statefulTasks.contains(t)));'
      says: "Won't this change the content of `allTasks`? Also `removeAll` returns a boolean."

## PR #11969 KAFKA-16369 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16369: Broker may not shut down when SocketServer fails to bind as Address already in use (#15530)
  broken KafkaServer.scala:452  socketServer.enableRequestProcessing(authorizerFutures)

## PR #13562 KAFKA-16408 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16408  kafka-get-offsets / GetOffsetShell doesn't handle --version or --help (#15583)
  broken GetOffsetShell.java:145  CommandLineUtils.printUsageAndExit(parser, "An interactive shell for getting topic-partition offsets.");
  - [    |  ] GetOffsetShell.java line=None orig=233 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by mimaison
      on: 'options.hasTopicOpt() ? options.topicOpt() : null,'
      says: "I think `options.topicOpt()` returns `null` if it's unset, so maybe we don't need to check `options.hasTopicOpt()`?"

## PR #13591 KAFKA-16217 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-16217: Stop the abort transaction try loop when closing producers (#15541)
  broken Sender.java:276  log.error("Error in kafka producer I/O thread while aborting transaction: ", e);
  - [    |  ] Sender.java line=272 orig=272 side=RIGHT outdated=True -> B[272, 272] dist=4 (text match (5 lines)) by jolshan
      on: '// It is possible for the transaction manager to throw errors when aborting. Catch these'
      says: 'Are these errors newly added in the PR?'

## PR #15048 KAFKA-16473 primary=False approved=True auto=False reanchored=True item=extra
F: KAFKA-16473: Use correct cluster ID when formatting log dir. (#15658)
  broken KafkaDockerWrapper.scala:90  private def formatStorageCmd(configsPath: Path, env: Map[String, String]): Array[String] = {
  broken KafkaDockerWrapper.scala:91  Array("format", "--cluster-id=" + env.get("CLUSTER_ID"), "-c", s"${configsPath.toString}/server.properties")
  - [    |RE] KafkaDockerWrapper.scala line=None orig=64 side=RIGHT outdated=True -> B[90, 90] dist=0 (line edited later; fuzzy match r=0.92, no ctx) by mimaison,omkreddy,viktorsomogyi
      on: 'private def formatStorageCmd(configsDir: String, env: Map[String, String]): Array[String] = {'
      B has: 'private def formatStorageCmd(configsPath: Path, env: Map[String, String]): Array[String] = {'
      says: "While I agree that it works, it's not a nice solution. Would it be a big refactor to use a specific method from `StorageTool` instead of `main`?"
  - [    |  ] KafkaDockerWrapper.scala line=None orig=31 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by viktorsomogyi
      on: 'val operation = args.head'
      says: 'While this is a simple command and it works, it would be more future proof to use argparse4j as do tools.'

## PR #14529 KAFKA-16424 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16424: remove truncated logs after alter dir (#15616)
  broken LogSegment.java:809  else if (logIfMissing)
  broken LogSegment.java:810  LOGGER.info("Failed to delete {} {} because it does not exist.", fileType, file.getAbsolutePath());
  - [    |  ] LogSegment.java line=818 orig=815 side=RIGHT outdated=True -> B[818, 818] dist=8 (text match (1 lines)) by divijvaidya
      on: 'public boolean deleted() {'
      says: 'Is this only visible for testing? If yes, please add an annotation.'

## PR #14909 KAFKA-16759 primary=False approved=False auto=False reanchored=False item=extra
F: KAFKA-16759: Handle telemetry push response while terminating (#15957)
  broken ClientTelemetryReporter.java:494  This is the case when client began termination sometime after the last push request
  broken ClientTelemetryReporter.java:495  was issued. Just getting the callback, hence need to ignore it.
  broken ClientTelemetryReporter.java:497  if (isTerminatingState()) {
  broken ClientTelemetryReporter.java:498  return;

## PR #6045 KAFKA-16833 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16833 Fixing PartitionInfo and Cluster equals and hashCode (#16062)
  broken Cluster.java:295  Objects.equals(clusterResource, cluster.clusterResource);
  broken Cluster.java:301  partitionsByTopicPartition, clusterResource);

## PR #7749 KAFKA-15156 primary=False approved=False auto=False reanchored=False item=extra
F: KAFKA-15156 Update cipherInformation correctly in DefaultChannelMetadataRegistry (#16169)
  broken DefaultChannelMetadataRegistry.java:17  package org.apache.kafka.common.network;
  broken DefaultChannelMetadataRegistry.java:19  public class DefaultChannelMetadataRegistry implements ChannelMetadataRegistry {
  broken DefaultChannelMetadataRegistry.java:20  private CipherInformation cipherInformation;
  broken DefaultChannelMetadataRegistry.java:21  private ClientInformation clientInformation;
  broken DefaultChannelMetadataRegistry.java:23  @Override
  broken DefaultChannelMetadataRegistry.java:24  public void registerCipherInformation(final CipherInformation cipherInformation) {
  broken DefaultChannelMetadataRegistry.java:25  if (this.cipherInformation != null) {
  broken DefaultChannelMetadataRegistry.java:26  this.cipherInformation = cipherInformation;
  broken DefaultChannelMetadataRegistry.java:30  @Override
  broken DefaultChannelMetadataRegistry.java:31  public CipherInformation cipherInformation() {
  broken DefaultChannelMetadataRegistry.java:32  return this.cipherInformation;
  broken DefaultChannelMetadataRegistry.java:35  @Override
  broken DefaultChannelMetadataRegistry.java:36  public void registerClientInformation(final ClientInformation clientInformation) {
  broken DefaultChannelMetadataRegistry.java:37  this.clientInformation = clientInformation;
  broken DefaultChannelMetadataRegistry.java:40  @Override
  broken DefaultChannelMetadataRegistry.java:41  public ClientInformation clientInformation() {
  broken DefaultChannelMetadataRegistry.java:42  return this.clientInformation;
  broken DefaultChannelMetadataRegistry.java:45  @Override
  broken DefaultChannelMetadataRegistry.java:46  public void close() {
  broken DefaultChannelMetadataRegistry.java:47  this.cipherInformation = null;
  broken DefaultChannelMetadataRegistry.java:48  this.clientInformation = null;

## PR #16321 KAFKA-16895 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-16895 fix off-by-one bug in RemoteCopyLagSegments (#16210)
  broken RemoteLogManager.java:908  long segmentsLag = log.onlyLocalLogSegmentsCount();

## PR #15986 KAFKA-16971 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16971 Fix the incorrect format string in QuorumConfigs#parseBootstrapServer (#16358)
  broken QuorumConfig.java:221  "Failed to parse host name from {} for the configuration {}. Each " +
  broken QuorumConfig.java:233  "Failed to parse host port from {} for the configuration {}. Each " +
  - [    |  ] QuorumConfig.java line=241 orig=234 side=RIGHT outdated=True -> B[241, 241] dist=8 (text match (5 lines)) by cmccabe,hachikuji
      on: 'return InetSocketAddress.createUnresolved(host, port);'
      says: 'Is this going to give us a nice exception message if the host is invalid?'

## PR #15834 KAFKA-16969 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-16969: Log error if config conficts with MV (#16366)
  broken MetadataVersionConfigValidator.java:64  RuntimeException exception = this.faultHandler.handleFault(
  broken MetadataVersionConfigValidator.java:66  if (exception != null) {
  broken MetadataVersionConfigValidator.java:67  throw exception;

## PR #11284 KAFKA-16345 primary=False approved=True auto=False reanchored=True item=extra
F: KAFKA-16345: Optionally URL-encode clientID and clientSecret in authorization header (#15475)
  broken SaslConfigs.java:223  .define(SaslConfigs.SASL_OAUTHBEARER_EXPECTED_ISSUER, ConfigDef.Type.STRING, null, ConfigDef.Importance.LOW, S
  broken AccessTokenRetrieverFactory.java:79  cu.validateInteger(SASL_LOGIN_READ_TIMEOUT_MS, false));
  broken HttpAccessTokenRetriever.java:122  Integer loginReadTimeoutMs) {
  broken HttpAccessTokenRetriever.java:151  String authorizationHeader = formatAuthorizationHeader(clientId, clientSecret);
  broken HttpAccessTokenRetriever.java:306  static String formatAuthorizationHeader(String clientId, String clientSecret) {
  - [    |RE] AccessTokenRetrieverFactory.java line=None orig=73 side=RIGHT outdated=True -> B[78, 78] dist=1 (line edited later; fuzzy match r=0.95, ctx(2 lines)->78) by junrao
      on: 'cu.validateInteger(SASL_LOGIN_CONNECT_TIMEOUT_MS, false, null),'
      B has: 'cu.validateInteger(SASL_LOGIN_CONNECT_TIMEOUT_MS, false),'
      says: 'This could just use the constructor without the min value. Ditto below.'
  - [    |  ] HttpAccessTokenRetriever.java line=None orig=278 side=RIGHT outdated=True -> B[300, 300] dist=6 (line edited later; fuzzy match r=0.82, no ctx) by junrao
      on: 'throw new IOException("The token endpoint response did not contain an access_token value");'
      B has: 'throw new IOException(String.format("The token endpoint response did not contain an access_token value. Respon'
      says: 'Should we include responseBody in the exception?'
  - [    |  ] SaslConfigs.java line=None orig=124 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by junrao
      on: '+ " setting.";'
      says: 'Should we add OAUTHBEARER_NOTE?'

## PR #12600 KAFKA-17085 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-17085: Handle tasks in state updater before tasks in task registry (#16555) (#16561)
  broken TaskManager.java:428  handleRunningAndSuspendedTasks(activeTasksToCreate, standbyTasksToCreate, tasksToRecycle, tasksToCloseClean);
  - [    |  ] TaskManager.java line=None orig=465 side=RIGHT outdated=True -> B[436, 436] dist=8 (line gone from B; placed after 3 preceding hunk lines) by lihaosky
      on: 'classifyRunningAndSuspendedTasks(activeTasksToCreate, standbyTasksToCreate, tasksToRecycle, tasksToCloseClean)'
      says: "noob question: are taskIds in `activeTasksToCreate` and `standbyTasksToCreate` always mutually exclusive? I guess standby is always disabled if there's only 1 host/node? "

## PR #12554 KAFKA-17098 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-17098: Re-add task to state updater if transit to RUNNING fails (#16570)
  broken TaskManager.java:756  "Could not complete restoration for %s due to the following exception; will retry",

## PR #6705 KAFKA-17234 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-17234: Partition.tryCompleteDelayedRequests should not throw (#16760)
  broken Partition.scala:748  private def tryCompleteDelayedRequests(): Unit = delayedOperations.checkAndCompleteAll()

## PR #13040 KAFKA-17181 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-17181 Replace fileChannel.write with Utils.writeFully to prevent partial write (#16707)
  broken ProducerStateManager.java:657  fileChannel.write(buffer);
  - [    |  ] ProducerStateManager.java line=None orig=661 side=RIGHT outdated=True -> B[663, 663] dist=6 (line edited later; fuzzy match r=0.82, no ctx) by ijuma
      on: 'return file.isFile() && file.getName().endsWith(LogFileUtils.PRODUCER_SNAPSHOT_FILE_SUFFIX);'
      B has: 'return Files.isRegularFile(path) && path.getFileName().toString().endsWith(LogFileUtils.PRODUCER_SNAPSHOT_FILE'
      says: 'I think we can implement this directly on the path without converting to File.'

## PR #14180 KAFKA-17553 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-17553 Fix shutdown race condition in StreamThreadTest (#17191)
  broken DefaultTaskExecutor.java:99  taskManager.awaitProcessableTasks();
  broken DefaultTaskManager.java:124  public void awaitProcessableTasks() throws InterruptedException {
  broken DefaultTaskManager.java:136  log.debug("Await blocking");
  broken DefaultTaskManager.java:137  tasksCondition.await();
  broken TaskManager.java:130  void awaitProcessableTasks() throws InterruptedException;
  - [    |  ] DefaultTaskManager.java line=None orig=131 side=RIGHT outdated=True -> B[131, 131] dist=5 (line edited later; fuzzy match r=0.96, ctx(4 lines)->131) by wcarlson5
      on: 'log.info("Await unblocked: returning early from await since a processable task {} was found", task.id());'
      B has: 'log.debug("Await unblocked: returning early from await since a processable task {} was found", task.id());'
      says: 'I think info might be too high of a log level. This should be called frequently right?'
  - [    |  ] TaskManager.java line=123 orig=123 side=RIGHT outdated=True -> B[123, 123] dist=7 (text match (5 lines)) by wcarlson5
      on: '* Signals that at least one task has become processable, e.g. because it was resumed or new records may be ava'
      says: 'I assume this method with be used in later commits?'

## PR #15387 KAFKA-17579 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-17579: Dynamic LogCleaner configurations are picked up on restart
  broken KafkaConfig.scala:1625  val logCleanerThreads = getInt(CleanerConfig.LOG_CLEANER_THREADS_PROP)
  broken KafkaConfig.scala:1635  val logCleanerDedupeBufferSize = getLong(CleanerConfig.LOG_CLEANER_DEDUPE_BUFFER_SIZE_PROP)
  broken KafkaConfig.scala:1636  val logCleanerDedupeBufferLoadFactor = getDouble(CleanerConfig.LOG_CLEANER_DEDUPE_BUFFER_LOAD_FACTOR_PROP)
  broken KafkaConfig.scala:1637  val logCleanerIoBufferSize = getInt(CleanerConfig.LOG_CLEANER_IO_BUFFER_SIZE_PROP)
  broken KafkaConfig.scala:1638  val logCleanerIoMaxBytesPerSecond = getDouble(CleanerConfig.LOG_CLEANER_IO_MAX_BYTES_PER_SECOND_PROP)
  broken KafkaConfig.scala:1642  val logCleanerBackoffMs = getLong(CleanerConfig.LOG_CLEANER_BACKOFF_MS_PROP)

## PR #14083 KAFKA-17415 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-17415 Avoid overflow of expired timestamp (#17026)
  broken DelegationTokenControlManager.java:191  long maxTimestamp = now + maxLifeTime;
  broken DelegationTokenControlManager.java:192  long expiryTimestamp = Math.min(maxTimestamp, now + tokenDefaultRenewLifetimeMs);
  broken DelegationTokenControlManager.java:319  } else {
  broken DelegationTokenControlManager.java:320  long expiryTimestamp = Math.min(myTokenInformation.maxTimestamp(),
  broken DelegationTokenControlManager.java:321  now + requestData.expiryTimePeriodMs());
  - [    |  ] DelegationTokenControlManager.java line=None orig=326 side=RIGHT outdated=True -> B[325, 325] dist=4 (line edited later; fuzzy match r=0.79, ctx(4 lines)->327) by rondagostino
      on: 'myTokenInformation.setExpiryTimestamp(expiryTimestamp);'
      B has: '.setExpiryTimestampMs(expiryTimestamp);'
      says: 'Same question as above -- should this really be done here, or should it be done when the record gets replayed?'
  - [    |  ] DelegationTokenControlManager.java line=None orig=205 side=RIGHT outdated=True -> B[176, 184] dist=7 (text match (5 lines, 3 occurrences, nearest)) by rondagostino
      on: '}'
      says: 'Should go at top of method?'
  - [    |  ] DelegationTokenControlManager.java line=311 orig=310 side=RIGHT outdated=True -> B[301, 311] dist=8 (text match (5 lines, 2 occurrences, nearest)) by rondagostino
      on: '}'
      says: 'Seems we check this string of conditions in multiple places -- worth refactoring it out into a single method so we can be confident that everybody checks everything?'
  - [    |  ] DelegationTokenControlManager.java line=336 orig=336 side=RIGHT outdated=True -> B[336, 336] dist=15 (text match (5 lines)) by omkreddy
      on: 'public List<ApiMessageAndVersion> sweepExpiredDelegationTokens() {'
      says: 'Do we have any test for this?'
  - [    |  ] DelegationTokenControlManager.java line=None orig=197 side=RIGHT outdated=True -> B[176, 176] dist=15 (line gone from B; placed after 4 preceding hunk lines) by rondagostino
      on: 'if (secretKeyString == null) {'
      says: 'Should reuse `!isEnabled()`, and same elsewhere'
  - [    |  ] DelegationTokenControlManager.java line=None orig=153 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rondagostino
      on: 'return false;'
      says: 'Simplify?  `return tokenInfo.owner().equals(renewer) || tokenInfo.renewers().contains(renewer);`\r\n'
  - [    |  ] DelegationTokenControlManager.java line=None orig=160 side=RIGHT outdated=True -> BNone dist=None (commented line and its context not present in B) by rondagostino
      on: 'return false;'
      says: 'Simplify? `return secretKeyString != null`'

## PR #16837 KAFKA-17751 primary=False approved=False auto=False reanchored=False item=extra
F: KAFKA-17751; fix pollTimeout calculation in pollFollowerAsVoter (#17434)
  broken KafkaRaftClient.java:3016  } else if (state.hasUpdateVoterPeriodExpired(currentTimeMs) &&
  broken KafkaRaftClient.java:3017  partitionState.lastKraftVersion().isReconfigSupported() &&
  broken KafkaRaftClient.java:3018  partitionState.lastVoterSet().voterNodeNeedsUpdate(quorum.localVoterNodeOrThrow())
  broken KafkaRaftClient.java:3019  ) {
  broken KafkaRaftClient.java:3020  backoffMs = maybeSendUpdateVoterRequest(state, currentTimeMs);

## PR #16023 KAFKA-17749 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-17749: Fix Throttler metrics name (#17430)
  broken Throttler.java:63  this.meter = new KafkaMetricsGroup(Throttler.class).newMeter(metricName, units, TimeUnit.SECONDS);

## PR #6771 KAFKA-17632 primary=True approved=False auto=False reanchored=False item=extra
F: KAFKA-17632: Fix RoundRobinPartitioner for even partition counts (#17620)
  broken RoundRobinPartitioner.java:74  public void close() {}

## PR #9883 KAFKA-18078 primary=False approved=False auto=False reanchored=False item=extra
F: KAFKA-18078 Fix failed MetricsTest.testJMXFilter (#17924)
  broken KafkaRaftServer.scala:43  KafkaMetricsReporter.startReporters(VerifiableProperties(config.originals))
  broken KafkaRaftServer.scala:44  KafkaYammerMetrics.INSTANCE.configure(config.originals)
  - [    |  ] KafkaRaftServer.scala line=37 orig=37 side=RIGHT outdated=True -> B[37, 37] dist=6 (text match (2 lines)) by cmccabe
      on: 'class KafkaRaftServer('
      says: 'Can we have a comment at least describing the fact that it can contain either a controller, broker, or both\r\n\r\n '

## PR #17502 KAFKA-18138 primary=False approved=True auto=False reanchored=False item=extra
F: KAFKA-18138: The controller must add all extant brokers to BrokerHeartbeatTracker when activating (#18009)
  broken PeriodicTaskControlManager.java:151  this.log = logContext.logger(OffsetControlManager.class);

## PR #12932 KAFKA-18199 primary=True approved=True auto=False reanchored=False item=extra
F: KAFKA-18199; Fix size calculation for nullable tagged structs (#18127)
  broken MessageDataGenerator.java:1336  VersionConditional.forVersions(field.nullableVersions(), possibleVersions).
  broken MessageDataGenerator.java:1337  ifMember(__ -> {
  broken MessageDataGenerator.java:1338  buffer.printf("_size.addBytes(1);%n");
  broken MessageDataGenerator.java:1339  }).
  broken MessageDataGenerator.java:1340  generate(buffer);
