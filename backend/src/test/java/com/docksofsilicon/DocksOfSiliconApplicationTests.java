package com.docksofsilicon;

import org.junit.jupiter.api.Test;

class DocksOfSiliconApplicationTests {

	@Test
	void applicationClassLoads() {
		DocksOfSiliconApplication application = new DocksOfSiliconApplication();
		org.junit.jupiter.api.Assertions.assertNotNull(application);
	}

}
